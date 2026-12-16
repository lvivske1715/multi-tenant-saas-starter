export type PlanId = "free" | "pro" | "team";
export type PaidPlanId = Exclude<PlanId, "free">;
export const BILLING_INTERVALS = ["month", "year"] as const;
export type BillingInterval = (typeof BILLING_INTERVALS)[number];

export const TRIAL_DAYS = 14;
export const CURRENCY = "usd";

export const PLANS = {
  free: {
    name: "Free",
    seatLimit: 3,
    projectLimit: 3,
    rank: 0,
    prices: null,
  },
  pro: {
    name: "Pro",
    seatLimit: 10,
    projectLimit: 25,
    rank: 1,
    prices: {
      month: { amount: 1900, lookupKey: "orgbase_pro_monthly" },
      year: { amount: 19000, lookupKey: "orgbase_pro_yearly" },
    },
  },
  team: {
    name: "Team",
    seatLimit: null,
    projectLimit: null,
    rank: 2,
    prices: {
      month: { amount: 4900, lookupKey: "orgbase_team_monthly" },
      year: { amount: 49000, lookupKey: "orgbase_team_yearly" },
    },
  },
} as const;

export const PAID_PLAN_IDS: readonly PaidPlanId[] = ["pro", "team"];

export const PAID_STATUSES = ["active", "trialing", "past_due"] as const;

export function isPaidStatus(status: string): boolean {
  return (PAID_STATUSES as readonly string[]).includes(status);
}

export function lookupKeyFor(plan: PaidPlanId, interval: BillingInterval): string {
  return PLANS[plan].prices[interval].lookupKey;
}

export function planForLookupKey(
  lookupKey: string,
): { plan: PaidPlanId; interval: BillingInterval } | null {
  for (const plan of PAID_PLAN_IDS) {
    for (const interval of BILLING_INTERVALS) {
      if (PLANS[plan].prices[interval].lookupKey === lookupKey) return { plan, interval };
    }
  }
  return null;
}
