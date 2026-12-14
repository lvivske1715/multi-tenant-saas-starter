import { findCustomer } from "./customer.ts";
import type { BillingDeps } from "./gateway/types.ts";

export async function cancelOrganizationSubscriptions(
  { gateway, db }: BillingDeps,
  organizationId: string,
): Promise<void> {
  const customer = await findCustomer(db, organizationId);
  if (customer) await gateway.cancelSubscriptions(customer);
}
