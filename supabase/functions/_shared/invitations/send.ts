import { type Caller, requireUser } from "../auth.ts";
import { badRequest, forbidden, guarded, json } from "../http.ts";
import type { MailGateway } from "../mail/gateway/index.ts";
import { buildInvitationMail } from "../mail/invitation.ts";
import type { Client } from "../supabase.ts";
import {
  canManageMembers,
  type InviteRole,
  type InviteStatus,
  MAX_INVITE_EMAILS,
} from "./types.ts";

export type InvitationDeps = { db: Client; mail: MailGateway; appUrl: string };

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID_PATTERN.test(value);

type InviteRequest =
  | { kind: "invite"; organizationId: string; emails: string[]; role: InviteRole }
  | { kind: "resend"; invitationId: string };

function parseRequest(body: unknown): InviteRequest | null {
  if (typeof body !== "object" || body === null) return null;
  const { organizationId, emails, role, invitationId } = body as Record<string, unknown>;
  if (invitationId !== undefined) {
    return isUuid(invitationId) ? { kind: "resend", invitationId } : null;
  }
  if (!isUuid(organizationId)) return null;
  if (role !== "admin" && role !== "member") return null;
  if (!Array.isArray(emails) || emails.length === 0 || emails.length > MAX_INVITE_EMAILS) {
    return null;
  }
  if (!emails.every((email) => typeof email === "string")) return null;
  return { kind: "invite", organizationId, emails: emails as string[], role };
}

export function handleSendInvitation(
  req: Request,
  deps: InvitationDeps,
): Promise<Response> {
  return guarded("send-invitation", "invitations unavailable", () => sendInvitation(req, deps));
}

async function sendInvitation(req: Request, deps: InvitationDeps): Promise<Response> {
  const input = parseRequest(await req.json().catch(() => null));
  if (!input) return badRequest("invalid request");

  const caller = await requireUser(req);
  if (caller instanceof Response) return caller;

  return input.kind === "invite"
    ? await inviteMany(caller, input, deps)
    : await resend(caller, input.invitationId, deps);
}

type SavedInvitation = { id: string; email: string; role: InviteRole };

async function fetchOrganizationName(caller: Caller, organizationId: string) {
  const { data, error } = await caller.client
    .from("organizations")
    .select("name")
    .eq("id", organizationId)
    .single();
  if (error) console.error("organization name lookup failed", error);
  return data?.name ?? null;
}

async function deliver(
  caller: Caller,
  deps: InvitationDeps,
  organizationName: string | null,
  invitation: SavedInvitation,
): Promise<boolean> {
  if (!organizationName) return false;

  try {
    await deps.mail.send(buildInvitationMail({
      to: invitation.email,
      organizationName,
      inviterName: caller.name ?? caller.email,
      role: invitation.role,
      link: `${deps.appUrl}/invite/${invitation.id}`,
    }));
    return true;
  } catch (error) {
    console.error("invitation mail failed", error);
    return false;
  }
}

async function inviteMany(
  caller: Caller,
  input: Extract<InviteRequest, { kind: "invite" }>,
  deps: InvitationDeps,
): Promise<Response> {
  const { data, error: membersError } = await caller.client.rpc("organization_members", {
    organization_id: input.organizationId,
  });
  if (membersError) throw membersError;
  const members = data as { user_id: string; email: string; role: string }[];
  const callerMember = members.find((member) => member.user_id === caller.id);
  if (!callerMember || !canManageMembers(callerMember.role)) return forbidden();
  const name = await fetchOrganizationName(caller, input.organizationId);
  const memberEmails = new Set(members.map((member) => member.email.toLowerCase()));

  const results: { email: string; status: InviteStatus }[] = [];
  const saved: { email: string; invitation: SavedInvitation }[] = [];
  const seen = new Set<string>();

  for (const raw of input.emails) {
    const email = raw.trim().toLowerCase();
    if (seen.has(email)) continue;
    seen.add(email);

    if (email.length > 320 || !EMAIL_PATTERN.test(email)) {
      results.push({ email, status: "invalid_email" });
      continue;
    }
    if (memberEmails.has(email)) {
      results.push({ email, status: "already_member" });
      continue;
    }

    const { data, error } = await caller.client
      .from("invitations")
      .insert({ organization_id: input.organizationId, email, role: input.role })
      .select("id, email, role")
      .single();

    if (error) {
      if (error.code === "42501") return forbidden();
      if (error.code === "23505") results.push({ email, status: "already_invited" });
      else if (error.code === "SL001") results.push({ email, status: "seat_limit" });
      else throw error;
      continue;
    }

    saved.push({ email, invitation: data });
  }

  const delivered = await Promise.all(
    saved.map(async ({ email, invitation }) => ({
      email,
      status:
        ((await deliver(caller, deps, name, invitation)) ? "sent" : "mail_failed") as InviteStatus,
    })),
  );

  return json({ results: [...results, ...delivered] });
}

async function resend(
  caller: Caller,
  invitationId: string,
  deps: InvitationDeps,
): Promise<Response> {
  const { data: invitation } = await caller.client
    .from("invitations")
    .select("id, email, role, organization_id")
    .eq("id", invitationId)
    .is("accepted_at", null)
    .is("declined_at", null)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!invitation) return json({ error: "invitation not found" }, 404);

  const { data: membership } = await caller.client
    .from("memberships")
    .select("role")
    .eq("organization_id", invitation.organization_id)
    .eq("user_id", caller.id)
    .maybeSingle();
  if (!membership || !canManageMembers(membership.role)) return forbidden();
  const name = await fetchOrganizationName(caller, invitation.organization_id);

  const sent = await deliver(caller, deps, name, invitation);
  return json({ status: sent ? "sent" : "mail_failed" }, sent ? 200 : 502);
}
