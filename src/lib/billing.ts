import {
  PLANS,
  TRIAL_DAYS,
  type BillingInterval,
  type PaidPlanId,
  type PlanId,
} from "../../supabase/functions/_shared/plans";

import { daysLeft, formatDate, pluralize } from "./helpers";

export { TRIAL_DAYS };
export type { BillingInterval, PaidPlanId, PlanId };

export const PLAN_ORDER: readonly PlanId[] = ["free", "pro", "team"];

export const PLAN_BLURB: Record<PlanId, string> = {
  free: "For trying things out with a small team.",
  pro: "For teams that work in several projects.",
  team: "For larger teams that need no limits.",
};

interface SubscriptionState {
  interval: string;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  trialEnd: string | null;
}

export function formatPrice(plan: PlanId, interval: BillingInterval): string {
  const prices = PLANS[plan].prices;
  if (!prices) return "$0";
  return `$${String(prices[interval].amount / 100)}`;
}

export function planFeatures(plan: PlanId): string[] {
  const { seatLimit, projectLimit } = PLANS[plan];
  const features = [
    seatLimit === null ? "Unlimited members" : `${String(seatLimit)} members`,
    projectLimit === null ? "Unlimited projects" : `${String(projectLimit)} projects`,
  ];
  if (plan !== "free") features.push(`${String(TRIAL_DAYS)}-day trial, once per organization`);
  return features;
}

export function trialLabel(trialEnd: string | null, now = Date.now()): string {
  if (!trialEnd) return "Trial";
  const days = daysLeft(trialEnd, now);
  return `Trial, ${String(days)} ${pluralize(days, "day", "days")} left`;
}

export function asInterval(value: string): BillingInterval {
  return value === "year" ? "year" : "month";
}

export function subscriptionText(
  plan: PlanId,
  subscription: SubscriptionState | null,
  trialUsed: boolean,
): string {
  if (!subscription) {
    return trialUsed
      ? "There is no paid subscription. Pick a plan to get more members and projects."
      : `There is no paid subscription. Start a ${String(TRIAL_DAYS)}-day trial of Pro or Team and nothing is charged until it ends.`;
  }

  const name = PLANS[plan].name;
  const interval = asInterval(subscription.interval);
  const price = `${formatPrice(plan, interval)} each ${interval}`;
  const end = subscription.currentPeriodEnd ? formatDate(subscription.currentPeriodEnd) : null;
  const trialEnd = subscription.trialEnd ? formatDate(subscription.trialEnd) : end;

  if (subscription.status === "past_due") {
    return `The last payment failed. Update the payment method in the portal to keep the ${name} plan.`;
  }
  if (subscription.cancelAtPeriodEnd) {
    return end
      ? `The ${name} plan is canceled and ends on ${end}. Until then everything keeps working.`
      : `The ${name} plan is canceled and ends with the current period.`;
  }
  if (subscription.status === "trialing") {
    return trialEnd
      ? `The trial ends on ${trialEnd}. After that ${price} is charged. Cancel before then and nothing is charged.`
      : `The trial is running. After it ends ${price} is charged.`;
  }
  return end ? `Renews on ${end} at ${price}.` : `Billed at ${price}.`;
}
