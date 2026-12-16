import type { BillingDeps } from "./gateway/types.ts";

export async function syncSubscription(
  { gateway, db }: BillingDeps,
  subscriptionId: string,
): Promise<boolean> {
  const fetchedAt = new Date().toISOString();
  const subscription = await gateway.getSubscription(subscriptionId);

  const { data: organizationId, error: lookupError } = await db.rpc(
    "billing_organization_for_customer",
    { stripe_customer_id: subscription.customerId },
  );
  if (lookupError) throw lookupError;
  if (!organizationId) {
    console.warn(`subscription ${subscription.id}: unknown customer ${subscription.customerId}`);
    return false;
  }

  if (!subscription.plan || !subscription.interval) {
    console.warn(`subscription ${subscription.id}: price is not part of a plan`);
    return false;
  }

  const { data, error } = await db.rpc("sync_subscription", {
    subscription: {
      id: subscription.id,
      organization_id: organizationId,
      plan: subscription.plan,
      interval: subscription.interval,
      status: subscription.status,
      current_period_end: subscription.currentPeriodEnd,
      cancel_at_period_end: subscription.cancelAtPeriodEnd,
      canceled_at: subscription.canceledAt,
      trial_end: subscription.trialEnd,
    },
    fetched_at: fetchedAt,
  });
  if (error) throw error;
  return data as boolean;
}
