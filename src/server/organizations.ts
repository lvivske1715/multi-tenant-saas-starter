import "server-only";

import { cache } from "react";

import { isPaidStatus } from "../../supabase/functions/_shared/plans";
import { getCurrentPlan } from "@/lib/team";
import type { Role } from "@/lib/team";
import type { Client } from "@/lib/supabase/types";

export interface MyOrganization {
  id: string;
  name: string;
  slug: string;
  role: Role;
  joinedAt: string;
}

export async function getMyOrganizations(client: Client, userId: string) {
  const { data, error } = await client
    .from("memberships")
    .select("role, created_at, organizations!inner(id, name, slug)")
    .eq("user_id", userId);
  if (error) throw error;

  return data
    .map(({ role, created_at, organizations }) => ({
      ...organizations,
      role,
      joinedAt: created_at,
    }))
    .sort((a, b) => a.name.localeCompare(b.name)) satisfies MyOrganization[];
}

export async function getMyInvitations(client: Client, email: string) {
  const { data, error } = await client
    .from("invitations")
    .select("id, role, expires_at, organizations!inner(name)")
    .eq("email", email.toLowerCase())
    .is("accepted_at", null)
    .is("declined_at", null)
    .gt("expires_at", new Date().toISOString());
  if (error) throw error;

  return data.map(({ id, role, expires_at, organizations }) => ({
    id,
    role,
    expiresAt: expires_at,
    organizationName: organizations.name,
  }));
}

export type MyInvitation = Awaited<ReturnType<typeof getMyInvitations>>[number];

export const getOrganizationBySlug = cache(async (client: Client, userId: string, slug: string) => {
  const { data, error } = await client
    .from("memberships")
    .select("role, created_at, organizations!inner(id, name, slug)")
    .eq("user_id", userId)
    .eq("organizations.slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data
    ? ({
        ...data.organizations,
        role: data.role,
        joinedAt: data.created_at,
      } satisfies MyOrganization)
    : null;
});

export const getOrganizationPlan = cache(async (client: Client, organizationId: string) => {
  const [subscriptions, organization] = await Promise.all([
    client
      .from("subscriptions")
      .select(
        "plan, interval, status, current_period_end, cancel_at_period_end, canceled_at, trial_end",
      )
      .eq("organization_id", organizationId),
    client.from("organizations").select("trial_used_at").eq("id", organizationId).single(),
  ]);
  if (subscriptions.error) throw subscriptions.error;
  if (organization.error) throw organization.error;

  const plan = getCurrentPlan(subscriptions.data);
  const current =
    plan === "free"
      ? undefined
      : subscriptions.data.find((item) => item.plan === plan && isPaidStatus(item.status));
  const canceledAt = subscriptions.data
    .flatMap((item) => (item.status === "canceled" && item.canceled_at ? [item.canceled_at] : []))
    .sort()
    .at(-1);

  return {
    plan,
    trialing: current?.status === "trialing",
    subscription: current
      ? {
          interval: current.interval,
          status: current.status,
          currentPeriodEnd: current.current_period_end,
          cancelAtPeriodEnd: current.cancel_at_period_end,
          trialEnd: current.trial_end,
        }
      : null,
    canceledAt: canceledAt ?? null,
    trialUsedAt: organization.data.trial_used_at,
  };
});
