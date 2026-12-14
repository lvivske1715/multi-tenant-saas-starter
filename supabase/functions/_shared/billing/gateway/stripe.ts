import Stripe from "stripe";

import { lookupKeyFor, planForLookupKey } from "../../plans.ts";
import type { BillingGateway, SubscriptionSnapshot } from "./types.ts";

export const cryptoProvider = Stripe.createSubtleCryptoProvider();

export function verifyEvent(
  payload: string,
  signature: string,
  secret: string,
): Promise<Stripe.Event> {
  return Stripe.webhooks.constructEventAsync(
    payload,
    signature,
    secret,
    undefined,
    cryptoProvider,
  );
}

const ENDED_STATUSES = new Set<Stripe.Subscription.Status>(["canceled", "incomplete_expired"]);

const toIso = (seconds: number | null | undefined) =>
  seconds ? new Date(seconds * 1000).toISOString() : null;

function toSnapshot(subscription: Stripe.Subscription): SubscriptionSnapshot {
  const item = subscription.items.data[0];
  const planInterval = item?.price.lookup_key ? planForLookupKey(item.price.lookup_key) : null;
  return {
    id: subscription.id,
    customerId: typeof subscription.customer === "string"
      ? subscription.customer
      : subscription.customer.id,
    plan: planInterval?.plan ?? null,
    interval: planInterval?.interval ?? null,
    status: subscription.status,
    currentPeriodEnd: toIso(item?.current_period_end),
    cancelAtPeriodEnd: subscription.cancel_at_period_end,
    canceledAt: toIso(subscription.canceled_at),
    trialEnd: toIso(subscription.trial_end),
  };
}

export function createStripeGateway(secretKey: string): BillingGateway {
  const stripe = new Stripe(secretKey, { httpClient: Stripe.createFetchHttpClient() });

  return {
    async createCustomer(organization) {
      const customer = await stripe.customers.create(
        { name: organization.name },
        { idempotencyKey: `customer-${organization.id}` },
      );
      return customer.id;
    },

    async openCheckout(input) {
      const lookupKey = lookupKeyFor(input.plan, input.interval);
      const prices = await stripe.prices.list({ lookup_keys: [lookupKey], active: true });
      const price = prices.data[0];
      if (!price) throw new Error(`price ${lookupKey} is not configured`);

      const open = await stripe.checkout.sessions.list({
        customer: input.customer,
        status: "open",
      });
      await Promise.all(open.data.map((session) => stripe.checkout.sessions.expire(session.id)));

      const session = await stripe.checkout.sessions.create({
        mode: "subscription",
        customer: input.customer,
        line_items: [{ price: price.id, quantity: 1 }],
        subscription_data: input.trialDays ? { trial_period_days: input.trialDays } : {},
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
      });
      if (!session.url) throw new Error(`checkout session ${session.id} has no URL`);
      return session.url;
    },

    async openPortal(input) {
      const session = await stripe.billingPortal.sessions.create({
        customer: input.customer,
        return_url: input.returnUrl,
      });
      return session.url;
    },

    async getSubscription(id) {
      return toSnapshot(await stripe.subscriptions.retrieve(id));
    },

    async cancelSubscriptions(customer) {
      for await (const subscription of stripe.subscriptions.list({ customer, status: "all" })) {
        if (ENDED_STATUSES.has(subscription.status)) continue;
        await stripe.subscriptions.cancel(subscription.id, undefined, {
          idempotencyKey: `cancel-${subscription.id}`,
        });
      }
    },
  };
}
