import type { Client } from "../supabase.ts";
import type { BillingDeps } from "./gateway/types.ts";

export async function ensureCustomer(
  { gateway, db }: BillingDeps,
  organization: { id: string; name: string },
): Promise<string> {
  const existing = await findCustomer(db, organization.id);
  if (existing) return existing;

  const customer = await gateway.createCustomer(organization);

  const { data, error } = await db.rpc("link_billing_customer", {
    organization_id: organization.id,
    stripe_customer_id: customer,
  });
  if (error) throw error;
  return data as string;
}

export async function findCustomer(db: Client, organizationId: string): Promise<string | null> {
  const { data, error } = await db.rpc("billing_customer_for_organization", {
    organization_id: organizationId,
  });
  if (error) throw error;
  return (data as string | null) ?? null;
}
