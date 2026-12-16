import type Stripe from "stripe";

import { badRequest, json } from "../../http.ts";
import type { BillingDeps } from "../gateway/types.ts";
import { verifyEvent } from "../gateway/stripe.ts";
import { syncSubscription } from "../sync_subscription.ts";

const SYNCED_EVENTS = new Set([
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
]);

type WebhookDeps = BillingDeps & { webhookSecret: string };

export async function handleWebhook(req: Request, deps: WebhookDeps): Promise<Response> {
  const signature = req.headers.get("stripe-signature");
  if (!signature) return badRequest("missing signature");

  const payload = await req.text();
  let event: Stripe.Event;
  try {
    event = await verifyEvent(payload, signature, deps.webhookSecret);
  } catch {
    return badRequest("invalid signature");
  }

  try {
    await routeEvent(event, deps);
  } catch (error) {
    console.error(`webhook ${event.id} (${event.type}) failed`, error);
    return json({ error: "webhook failed" }, 500);
  }
  return json({ received: true });
}

async function routeEvent(event: Stripe.Event, deps: BillingDeps): Promise<void> {
  if (SYNCED_EVENTS.has(event.type)) {
    await syncSubscription(deps, (event.data.object as Stripe.Subscription).id);
    return;
  }

  if (event.type === "customer.subscription.trial_will_end") {
    const subscription = event.data.object as Stripe.Subscription;
    console.log(`subscription ${subscription.id}: trial ends soon`);
  }
}
