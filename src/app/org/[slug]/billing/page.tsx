import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { asInterval, subscriptionText, trialLabel } from "@/lib/billing";
import { getPlanName, getProjectLimit, getSeatLimit } from "@/lib/team";
import { getOrganizationBySlug, getOrganizationPlan } from "@/server/organizations";
import { requireUser } from "@/server/require-user";

import { CheckoutNotice } from "./components/checkout-notice";
import { CurrentPlan } from "./components/current-plan";
import { PlanCards } from "./components/plan-cards";
import { Usage } from "./components/usage";

export const metadata: Metadata = { title: "Billing" };

export default async function BillingPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ checkout?: string }>;
}) {
  const [{ slug }, { checkout }] = await Promise.all([params, searchParams]);
  const { client, user } = await requireUser();
  const organization = await getOrganizationBySlug(client, user.id, slug);
  if (!organization) notFound();

  const [seatsResult, projectsResult, state] = await Promise.all([
    client.rpc("organization_seat_usage", { organization_id: organization.id }),
    client
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organization.id),
    getOrganizationPlan(client, organization.id),
  ]);
  if (seatsResult.error) throw seatsResult.error;
  if (projectsResult.error) throw projectsResult.error;

  const { plan, subscription, trialUsedAt } = state;
  const isOwner = organization.role === "owner";
  const seats = seatsResult.data;
  const nowMs = new Date().getTime();

  return (
    <div className="flex max-w-[1000px] flex-col gap-7">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[24px] leading-[1.2] font-semibold tracking-[-0.01em] lg:text-[28px]">
          Billing
        </h1>
        <p className="text-[14px] text-muted-foreground lg:text-[15px]">
          Only the owner can change the plan or payment details.
        </p>
      </div>

      {checkout === "success" || checkout === "canceled" ? (
        <CheckoutNotice status={checkout} />
      ) : null}

      <section className="grid rounded-xl border border-border bg-card [grid-template-columns:repeat(auto-fit,minmax(280px,1fr))] [&>*+*]:border-t [&>*+*]:border-border sm:[&>*+*]:border-t-0 sm:[&>*+*]:border-l">
        <CurrentPlan
          organizationId={organization.id}
          planName={getPlanName(plan)}
          badge={
            subscription?.status === "trialing" ? trialLabel(subscription.trialEnd, nowMs) : null
          }
          text={subscriptionText(plan, subscription, trialUsedAt !== null)}
          canManage={isOwner && subscription !== null}
        />
        <Usage
          seats={seats}
          seatLimit={getSeatLimit(plan)}
          projects={projectsResult.count ?? 0}
          projectLimit={getProjectLimit(plan)}
        />
      </section>

      <PlanCards
        organizationId={organization.id}
        currentPlan={plan}
        hasSubscription={subscription !== null}
        initialInterval={asInterval(subscription?.interval ?? "month")}
        isOwner={isOwner}
        trialUsed={trialUsedAt !== null}
      />
    </div>
  );
}
