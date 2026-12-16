import { GENERIC_ERROR } from "@/lib/helpers";
import { callFunction } from "@/lib/supabase/browser";
import type { Client } from "@/lib/supabase/types";
import type { BillingInterval, PaidPlanId } from "@/lib/billing";

type BillingResult = { ok: true } | { ok: false; status: number; message: string };

async function redirectTo(
  client: Client,
  name: string,
  body: Record<string, unknown>,
  conflict: string,
): Promise<BillingResult> {
  const result = await callFunction<{ url?: unknown }>(client, name, body);
  if (result.ok) {
    if (typeof result.data.url !== "string") {
      return { ok: false, status: 500, message: GENERIC_ERROR };
    }
    window.location.assign(result.data.url);
    return { ok: true };
  }
  if (result.status === 403) {
    return { ok: false, status: 403, message: "Only the owner can change the plan." };
  }
  if (result.status === 409) return { ok: false, status: 409, message: conflict };
  return { ok: false, status: result.status, message: GENERIC_ERROR };
}

export function startCheckout(
  client: Client,
  organizationId: string,
  plan: PaidPlanId,
  interval: BillingInterval,
) {
  return redirectTo(
    client,
    "create-checkout",
    { organization_id: organizationId, plan, interval },
    "This organization already has a subscription. Manage it below.",
  );
}

export function openPortal(client: Client, organizationId: string) {
  return redirectTo(
    client,
    "create-portal",
    { organization_id: organizationId },
    "There is no billing account yet. Start a trial from one of the plans below.",
  );
}
