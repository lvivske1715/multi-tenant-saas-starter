import Stripe from "stripe";

import { requireEnv } from "../supabase/functions/_shared/env.ts";
import {
  BILLING_INTERVALS,
  CURRENCY,
  PAID_PLAN_IDS,
  PLANS,
} from "../supabase/functions/_shared/plans.ts";

const key = requireEnv("STRIPE_SECRET_KEY");
if (!key.startsWith("sk_test_") && !key.startsWith("rk_test_")) {
  throw new Error("stripe:seed only runs against a Stripe test key");
}

const stripe = new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
const PORTAL_MARKER = "orgbase_portal";

const portalProducts: { product: string; prices: string[] }[] = [];

for (const planId of PAID_PLAN_IDS) {
  const plan = PLANS[planId];
  const lookupKeys = Object.values(plan.prices).map((price) => price.lookupKey);
  const existing = await stripe.prices.list({ lookup_keys: lookupKeys, active: true });
  const byKey = new Map(existing.data.map((price) => [price.lookup_key, price]));

  let productId = existing.data[0] ? String(existing.data[0].product) : null;
  productId ??= (await stripe.products.create({ name: `Orgbase ${plan.name}` })).id;

  const prices: string[] = [];
  for (const interval of BILLING_INTERVALS) {
    const { amount, lookupKey } = plan.prices[interval];
    const found = byKey.get(lookupKey);
    if (found) {
      prices.push(found.id);
      console.log(`price ${lookupKey}: exists`);
      continue;
    }
    const created = await stripe.prices.create({
      product: productId,
      currency: CURRENCY,
      unit_amount: amount,
      recurring: { interval },
      lookup_key: lookupKey,
    });
    prices.push(created.id);
    console.log(`price ${lookupKey}: created`);
  }
  portalProducts.push({ product: productId, prices });
}

const configurations = await stripe.billingPortal.configurations.list({ active: true });
if (configurations.data.some((config) => config.metadata?.marker === PORTAL_MARKER)) {
  console.log("portal configuration: exists");
} else {
  await stripe.billingPortal.configurations.create({
    metadata: { marker: PORTAL_MARKER },
    business_profile: { headline: "Orgbase billing" },
    features: {
      customer_update: { enabled: true, allowed_updates: ["email", "name", "address"] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
      subscription_update: {
        enabled: true,
        default_allowed_updates: ["price"],
        products: portalProducts,
        proration_behavior: "create_prorations",
      },
    },
  });
  console.log("portal configuration: created");
}
