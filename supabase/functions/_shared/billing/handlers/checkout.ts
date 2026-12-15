import { requireOwner } from "../../auth.ts";
import { badRequest, conflict, json } from "../../http.ts";
import {
  BILLING_INTERVALS,
  type BillingInterval,
  isPaidStatus,
  PAID_PLAN_IDS,
  type PaidPlanId,
  TRIAL_DAYS,
} from "../../plans.ts";
import { ensureCustomer } from "../customer.ts";
import type { BillingDeps } from "../gateway/types.ts";

type CheckoutRequest = { organization_id: string; plan: PaidPlanId; interval: BillingInterval };
type CheckoutDeps = BillingDeps & { appUrl: string };

function parseCheckoutRequest(body: unknown): CheckoutRequest | null {
  if (typeof body !== "object" || body === null) return null;
  const { organization_id, plan, interval } = body as Record<string, unknown>;
  if (typeof organization_id !== "string") return null;
  if (!PAID_PLAN_IDS.includes(plan as PaidPlanId)) return null;
  if (!BILLING_INTERVALS.includes(interval as BillingInterval)) return null;
  return { organization_id, plan: plan as PaidPlanId, interval: interval as BillingInterval };
}

export async function handleCheckout(req: Request, deps: CheckoutDeps): Promise<Response> {
  try {
    return await startCheckout(req, deps);
  } catch (error) {
    console.error("checkout failed", error);
    return json({ error: "billing unavailable" }, 500);
  }
}

async function startCheckout(req: Request, deps: CheckoutDeps): Promise<Response> {
  const input = parseCheckoutRequest(await req.json().catch(() => null));
  if (!input) return badRequest("invalid request");

  const denied = await requireOwner(req, input.organization_id);
  if (denied) return denied;

  const { data: organization } = await deps.db
    .from("organizations")
    .select("id, name, slug, trial_used_at")
    .eq("id", input.organization_id)
    .single();
  if (!organization) return badRequest("organization not found");

  const { data: subscriptions } = await deps.db
    .from("subscriptions")
    .select("status")
    .eq("organization_id", organization.id);
  if (subscriptions?.some((subscription) => isPaidStatus(subscription.status))) {
    return conflict("organization already has a subscription");
  }

  const customer = await ensureCustomer(deps, organization);
  const billingUrl = `${deps.appUrl}/org/${organization.slug}/billing`;

  const url = await deps.gateway.openCheckout({
    customer,
    plan: input.plan,
    interval: input.interval,
    trialDays: organization.trial_used_at ? null : TRIAL_DAYS,
    successUrl: `${billingUrl}?checkout=success`,
    cancelUrl: `${billingUrl}?checkout=canceled`,
  });

  return json({ url });
}
