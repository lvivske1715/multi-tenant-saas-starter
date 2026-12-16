import { randomUUID } from "node:crypto";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/supabase/database.types";

import { requireEnv } from "./env";

const authOptions = { auth: { persistSession: false, autoRefreshToken: false } };

export function serviceClient() {
  return createClient<Database>(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("SUPABASE_SECRET_KEY"),
    authOptions,
  );
}

export function uniqueId() {
  return randomUUID().slice(0, 8);
}

export function newPassword() {
  return `pw-${randomUUID()}`;
}

export async function createConfirmedUser(name: string) {
  const email = `user-${uniqueId()}@example.test`;
  const password = newPassword();
  const { error } = await serviceClient().auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error) throw error;
  return { email, password };
}

export async function signedInClient(user: { email: string; password: string }) {
  const client = createClient<Database>(
    requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    authOptions,
  );
  const { error } = await client.auth.signInWithPassword(user);
  if (error) throw error;
  return client;
}

function unwrap(result: { error: { message: string } | null }) {
  if (result.error) throw new Error(result.error.message);
}

function unwrapRow<T>(result: { data: T; error: { message: string } | null }): NonNullable<T> {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null || result.data === undefined) throw new Error("Expected a row");
  return result.data;
}

export async function createOrganizationWithMember(slug: string) {
  const owner = await createConfirmedUser("Olivia Owner");
  const member = await createConfirmedUser("Mark Member");

  const ownerClient: SupabaseClient<Database> = await signedInClient(owner);
  unwrap(await ownerClient.from("organizations").insert({ name: `Org ${slug}`, slug }));
  const organization = unwrapRow(
    await ownerClient.from("organizations").select("id").eq("slug", slug).single(),
  );
  const invitation = unwrapRow(
    await ownerClient
      .from("invitations")
      .insert({ organization_id: organization.id, email: member.email, role: "member" })
      .select("id")
      .single(),
  );

  const memberClient = await signedInClient(member);
  unwrap(await memberClient.rpc("accept_invitation", { invitation_id: invitation.id }));
  return { owner, member };
}

export async function startProTrial(slug: string) {
  const service = serviceClient();
  const organization = unwrapRow(
    await service.from("organizations").select("id").eq("slug", slug).single(),
  );
  unwrap(
    await service.rpc("link_billing_customer", {
      organization_id: organization.id,
      stripe_customer_id: `cus_${uniqueId()}`,
    }),
  );
  const now = new Date();
  const trialEnd = new Date(now.getTime() + 14 * 86_400_000).toISOString();
  unwrap(
    await service.rpc("sync_subscription", {
      subscription: {
        id: `sub_${uniqueId()}`,
        organization_id: organization.id,
        plan: "pro",
        interval: "month",
        status: "trialing",
        current_period_end: trialEnd,
        cancel_at_period_end: false,
        canceled_at: null,
        trial_end: trialEnd,
      },
      fetched_at: now.toISOString(),
    }),
  );
}

interface MailpitMessage {
  ID: string;
  Subject: string;
}

export async function waitForMail(to: string, subjectPart: string): Promise<string> {
  const base = requireEnv("MAILPIT_URL");
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    const search = await fetch(`${base}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
    const { messages } = (await search.json()) as { messages: MailpitMessage[] };
    const found = messages.find((message) => message.Subject.includes(subjectPart));
    if (found) {
      const full = await fetch(`${base}/api/v1/message/${found.ID}`);
      const { HTML, Text } = (await full.json()) as { HTML: string; Text: string };
      return HTML || Text;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`No email "${subjectPart}" for ${to} arrived in Mailpit`);
}

export function linkPath(html: string, pathPrefix: string): string {
  const match = new RegExp(`href="([^"]*${pathPrefix}[^"]*)"`).exec(html);
  if (!match?.[1]) throw new Error(`No link to ${pathPrefix} in the email`);
  const url = new URL(match[1].replaceAll("&amp;", "&"));
  return `${url.pathname}${url.search}`;
}
