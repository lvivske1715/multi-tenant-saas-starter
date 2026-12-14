import type { BillingGateway, CheckoutInput, SubscriptionSnapshot } from "./types.ts";

export type MemoryGateway = BillingGateway & {
  checkouts: (CheckoutInput & { url: string })[];
  subscriptions: Map<string, SubscriptionSnapshot>;
};

export function createMemoryGateway(): MemoryGateway {
  const customers = new Map<string, string>();
  const checkouts: (CheckoutInput & { url: string })[] = [];
  const subscriptions = new Map<string, SubscriptionSnapshot>();

  return {
    checkouts,
    subscriptions,

    createCustomer(organization) {
      const id = customers.get(organization.id) ?? `cus_${crypto.randomUUID()}`;
      customers.set(organization.id, id);
      return Promise.resolve(id);
    },

    openCheckout(input) {
      const url = `https://checkout.stripe.test/${crypto.randomUUID()}`;
      checkouts.push({ ...input, url });
      return Promise.resolve(url);
    },

    openPortal(input) {
      return Promise.resolve(`https://billing.stripe.test/${input.customer}`);
    },

    getSubscription(id) {
      const subscription = subscriptions.get(id);
      return subscription
        ? Promise.resolve(subscription)
        : Promise.reject(new Error(`No such subscription: ${id}`));
    },

    cancelSubscriptions(customer) {
      for (const [id, subscription] of subscriptions) {
        if (subscription.customerId !== customer || subscription.status === "canceled") continue;
        subscriptions.set(id, {
          ...subscription,
          status: "canceled",
          canceledAt: new Date().toISOString(),
        });
      }
      return Promise.resolve();
    },
  };
}
