"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { CheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { openPortal, startCheckout } from "@/lib/billing-actions";
import { PLAN_BLURB, PLAN_ORDER, TRIAL_DAYS, formatPrice, planFeatures } from "@/lib/billing";
import type { BillingInterval, PlanId } from "@/lib/billing";
import { cx } from "@/lib/cx";
import { useSupabase } from "@/lib/supabase/browser";
import { getPlanName } from "@/lib/team";

export function PlanCards({
  organizationId,
  currentPlan,
  hasSubscription,
  initialInterval,
  isOwner,
  trialUsed,
}: {
  organizationId: string;
  currentPlan: PlanId;
  hasSubscription: boolean;
  initialInterval: BillingInterval;
  isOwner: boolean;
  trialUsed: boolean;
}) {
  const router = useRouter();
  const client = useSupabase();
  const notify = useToast();
  const [interval, setInterval] = useState<BillingInterval>(initialInterval);
  const [busy, setBusy] = useState<PlanId | null>(null);

  async function choose(plan: PlanId) {
    setBusy(plan);
    const result =
      hasSubscription || plan === "free"
        ? await openPortal(client, organizationId)
        : await startCheckout(client, organizationId, plan, interval);
    if (result.ok) return;
    setBusy(null);
    notify("Couldn’t continue", "error", result.message);
    if (result.status === 409) router.refresh();
  }

  function action(plan: PlanId) {
    if (!hasSubscription) {
      if (plan === "free") return null;
      return trialUsed ? "Upgrade" : `Start ${String(TRIAL_DAYS)}-day trial`;
    }
    if (plan === currentPlan) return "Manage subscription";
    return PLAN_ORDER.indexOf(plan) > PLAN_ORDER.indexOf(currentPlan) ? "Upgrade" : "Downgrade";
  }

  function variant(plan: PlanId) {
    if (!hasSubscription) return "brand";
    return plan === currentPlan ? "primary" : "outline";
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-semibold">Plans</h2>
        <div
          role="radiogroup"
          aria-label="Billing period"
          className="flex gap-1 rounded-[10px] bg-track p-1"
        >
          {(
            [
              ["month", "Monthly"],
              ["year", "Yearly"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={interval === value}
              onClick={() => {
                setInterval(value);
              }}
              className={cx(
                "h-8 rounded-[7px] border px-3 text-[13px] focus-visible:outline-2",
                interval === value
                  ? "border-input bg-card font-medium"
                  : "border-transparent text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
        {PLAN_ORDER.map((plan) => {
          const current = plan === currentPlan;
          const label = isOwner ? action(plan) : null;
          return (
            <div
              key={plan}
              className={cx(
                "flex flex-col gap-4 rounded-xl bg-card p-6",
                current ? "border-[1.5px] border-primary" : "border border-border",
              )}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-semibold">{getPlanName(plan)}</h3>
                {current ? (
                  <span className="text-[12px] font-medium text-muted-foreground">
                    Current plan
                  </span>
                ) : null}
              </div>
              <p className="min-h-[42px] text-[14px] text-muted-foreground">{PLAN_BLURB[plan]}</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[30px] font-semibold tracking-[-0.02em]">
                  {formatPrice(plan, interval)}
                </span>
                <span className="text-[14px] text-muted-foreground">per {interval}</span>
              </div>
              {label ? (
                <Button
                  size="page"
                  variant={variant(plan)}
                  className="font-medium!"
                  disabled={busy !== null}
                  onClick={() => void choose(plan)}
                >
                  {busy === plan ? "Opening..." : label}
                </Button>
              ) : (
                <div aria-hidden className="h-10" />
              )}
              <ul className="flex flex-col gap-2.5 border-t border-border pt-4 text-[14px]">
                {planFeatures(plan).map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <span className="mt-0.5 shrink-0">
                      <CheckIcon />
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {isOwner ? null : (
        <p className="text-[14px] text-muted-foreground">Only the owner can change the plan.</p>
      )}
      <p className="max-w-[680px] text-[13px] leading-normal text-muted-foreground">
        Moving to a smaller plan never deletes anything. If you are over a limit, existing members
        and projects stay, and new ones are blocked until you are back under it.
      </p>
    </section>
  );
}
