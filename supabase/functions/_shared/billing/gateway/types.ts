import type { BillingInterval, PaidPlanId } from "../../plans.ts";
import type { Client } from "../../supabase.ts";

export type SubscriptionSnapshot = {
  id: string;
  customerId: string;
  plan: PaidPlanId | null;
  interval: BillingInterval | null;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  canceledAt: string | null;
  trialEnd: string | null;
};

export type CheckoutInput = {
  customer: string;
  plan: PaidPlanId;
  interval: BillingInterval;
  trialDays: number | null;
  successUrl: string;
  cancelUrl: string;
};

export type BillingGateway = {
  createCustomer(organization: { id: string; name: string }): Promise<string>;
  openCheckout(input: CheckoutInput): Promise<string>;
  openPortal(input: { customer: string; returnUrl: string }): Promise<string>;
  getSubscription(id: string): Promise<SubscriptionSnapshot>;
  cancelSubscriptions(customer: string): Promise<void>;
};

export type BillingDeps = { gateway: BillingGateway; db: Client };
