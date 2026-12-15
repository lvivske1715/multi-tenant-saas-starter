import { requireOwner } from "../../auth.ts";
import { badRequest, conflict, json } from "../../http.ts";
import { findCustomer } from "../customer.ts";
import type { BillingDeps } from "../gateway/types.ts";

type PortalDeps = BillingDeps & { appUrl: string };

export async function handlePortal(req: Request, deps: PortalDeps): Promise<Response> {
  try {
    return await openBillingPortal(req, deps);
  } catch (error) {
    console.error("portal failed", error);
    return json({ error: "billing unavailable" }, 500);
  }
}

async function openBillingPortal(req: Request, deps: PortalDeps): Promise<Response> {
  const body = await req.json().catch(() => null);
  const organizationId = typeof body?.organization_id === "string" ? body.organization_id : null;
  if (!organizationId) return badRequest("invalid request");

  const denied = await requireOwner(req, organizationId);
  if (denied) return denied;

  const { data: organization } = await deps.db
    .from("organizations")
    .select("slug")
    .eq("id", organizationId)
    .single();
  if (!organization) return badRequest("organization not found");

  const customer = await findCustomer(deps.db, organizationId);
  if (!customer) return conflict("organization has no billing account");

  const url = await deps.gateway.openPortal({
    customer,
    returnUrl: `${deps.appUrl}/org/${organization.slug}/billing`,
  });
  return json({ url });
}
