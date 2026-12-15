import "server-only";

import { cache } from "react";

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
  const { data, error } = await client
    .from("subscriptions")
    .select("plan, status")
    .eq("organization_id", organizationId);
  if (error) throw error;
  const plan = getCurrentPlan(data);
  const trialing =
    plan !== "free" && data.some((item) => item.plan === plan && item.status === "trialing");
  return { plan, trialing };
});
