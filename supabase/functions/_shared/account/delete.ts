import { requireOwner, requireUser } from "../auth.ts";
import { cancelOrganizationSubscriptions } from "../billing/release.ts";
import type { BillingDeps } from "../billing/gateway/types.ts";
import { badRequest, guarded, json, unauthorized } from "../http.ts";

export function handleDeleteOrganization(req: Request, deps: BillingDeps): Promise<Response> {
  return guarded("delete-organization", "deletion failed", () => deleteOrganization(req, deps));
}

async function deleteOrganization(req: Request, deps: BillingDeps): Promise<Response> {
  const body = await req.json().catch(() => null);
  const organizationId = typeof body?.organization_id === "string" ? body.organization_id : null;
  const confirmName = typeof body?.confirm_name === "string" ? body.confirm_name : null;
  if (!organizationId || confirmName === null) return badRequest("invalid request");

  const denied = await requireOwner(req, organizationId);
  if (denied) return denied;

  const { data: organization } = await deps.db
    .from("organizations")
    .select("name")
    .eq("id", organizationId)
    .single();
  if (!organization) return badRequest("organization not found");
  if (organization.name !== confirmName) return badRequest("name does not match");

  await purgeOrganization(deps, organizationId);
  return json({ deleted: true });
}

async function purgeOrganization(deps: BillingDeps, organizationId: string): Promise<void> {
  await cancelOrganizationSubscriptions(deps, organizationId);
  const { error } = await deps.db.from("organizations").delete().eq("id", organizationId);
  if (error) throw error;
}

export function handleDeleteAccount(req: Request, deps: BillingDeps): Promise<Response> {
  return guarded("delete-account", "deletion failed", () => deleteAccount(req, deps));
}

async function deleteAccount(req: Request, deps: BillingDeps): Promise<Response> {
  const caller = await requireUser(req);
  if (caller instanceof Response) return caller;

  const { data: account } = await deps.db.auth.admin.getUserById(caller.id);
  if (!account.user) return unauthorized();

  const { data: owned, error } = await deps.db
    .from("memberships")
    .select("organization_id")
    .eq("user_id", caller.id)
    .eq("role", "owner");
  if (error) throw error;

  const ownedIds = owned.map((membership) => membership.organization_id);
  const sizes = new Map<string, number>();
  if (ownedIds.length > 0) {
    const { data: members, error: membersError } = await deps.db
      .from("memberships")
      .select("organization_id")
      .in("organization_id", ownedIds);
    if (membersError) throw membersError;
    for (const { organization_id } of members) {
      sizes.set(organization_id, (sizes.get(organization_id) ?? 0) + 1);
    }
  }

  const alone = ownedIds.filter((id) => (sizes.get(id) ?? 0) <= 1);
  const blockingIds = ownedIds.filter((id) => (sizes.get(id) ?? 0) > 1);
  const blocking: { id: string; name: string }[] = [];
  if (blockingIds.length > 0) {
    const { data: organizations, error: namesError } = await deps.db
      .from("organizations")
      .select("id, name")
      .in("id", blockingIds);
    if (namesError) throw namesError;
    blocking.push(...organizations);
  }

  if (blocking.length > 0) {
    return json({ error: "transfer ownership first", organizations: blocking }, 409);
  }

  await Promise.all(alone.map((organizationId) => purgeOrganization(deps, organizationId)));

  const { error: deleteError } = await deps.db.auth.admin.deleteUser(caller.id);
  if (deleteError) throw deleteError;
  return json({ deleted: true });
}
