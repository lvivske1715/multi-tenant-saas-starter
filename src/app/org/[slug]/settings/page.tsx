import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { displayName } from "@/lib/helpers";
import { canManage, getPlanName } from "@/lib/team";
import { orgPath } from "@/lib/routes";
import type { Client } from "@/lib/supabase/types";
import {
  getMyInvitations,
  getMyOrganizations,
  getOrganizationBySlug,
  getOrganizationPlan,
} from "@/server/organizations";
import { requireUser } from "@/server/require-user";

import { OrganizationTab } from "./components/organization-tab";
import { ProfileTab } from "./components/profile-tab";
import { SecurityTab } from "./components/security-tab";

export const metadata: Metadata = { title: "Settings" };

const TABS = ["organization", "profile", "security"] as const;

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const [{ slug }, { tab }] = await Promise.all([params, searchParams]);
  const { client, user } = await requireUser();
  const organization = await getOrganizationBySlug(client, user.id, slug);
  if (!organization) notFound();

  const active = TABS.find((value) => value === tab) ?? "organization";
  const showActions =
    (active === "organization" && canManage(organization.role)) || active === "profile";

  return (
    <div className="flex max-w-[920px] flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[28px]">
          Settings
        </h1>
        {showActions ? (
          <div className="flex gap-2">
            <Button
              type="reset"
              form="settings-form"
              variant="outline"
              size="page"
              className="font-medium"
            >
              Discard
            </Button>
            <Button type="submit" form="settings-form" size="page" className="font-medium">
              Save changes
            </Button>
          </div>
        ) : null}
      </div>
      <Tabs
        active={active}
        items={[
          { id: "organization", label: "Organization", href: orgPath(slug, "settings") },
          { id: "profile", label: "Your profile", href: orgPath(slug, "settings?tab=profile") },
          {
            id: "security",
            label: "Password and sessions",
            href: orgPath(slug, "settings?tab=security"),
          },
        ]}
      />
      <section className="rounded-xl border border-border bg-card">
        {active === "organization" ? (
          <OrganizationTab {...await loadOrganizationData(client, organization, user.id)} />
        ) : null}
        {active === "profile" ? <ProfileTab {...await loadProfileData(client, user)} /> : null}
        {active === "security" ? <SecurityTab /> : null}
      </section>
    </div>
  );
}

type Organization = NonNullable<Awaited<ReturnType<typeof getOrganizationBySlug>>>;

async function loadOrganizationData(client: Client, organization: Organization, viewerId: string) {
  const manager = canManage(organization.role);
  const [membersResult, projectsResult, invitationsResult, { plan }] = await Promise.all([
    client.rpc("organization_members", { organization_id: organization.id }),
    client
      .from("projects")
      .select("id", { count: "exact", head: true })
      .eq("organization_id", organization.id),
    manager
      ? client
          .from("invitations")
          .select("id", { count: "exact", head: true })
          .eq("organization_id", organization.id)
          .is("accepted_at", null)
          .is("declined_at", null)
          .gt("expires_at", new Date().toISOString())
      : Promise.resolve({ count: 0, error: null }),
    getOrganizationPlan(client, organization.id),
  ]);
  if (membersResult.error) throw membersResult.error;
  if (projectsResult.error) throw projectsResult.error;
  if (invitationsResult.error) throw invitationsResult.error;

  const members = membersResult.data;
  const owner = members.find((member) => member.role === "owner");

  return {
    organization,
    owner: owner ? { name: displayName(owner), email: owner.email } : null,
    candidates: members
      .filter((member) => member.user_id !== viewerId)
      .map((member) => ({
        userId: member.user_id,
        label: displayName(member),
        email: member.email,
        role: member.role,
      })),
    counts: {
      projects: projectsResult.count ?? 0,
      members: members.length,
      pendingInvitations: invitationsResult.count ?? 0,
      paidPlan: plan === "free" ? null : getPlanName(plan),
    },
  };
}

async function loadProfileData(
  client: Client,
  user: { id: string; name: string | null; email: string },
) {
  const [organizations, invitations] = await Promise.all([
    getMyOrganizations(client, user.id),
    getMyInvitations(client, user.email),
  ]);

  const ownedIds = organizations.filter((item) => item.role === "owner").map((item) => item.id);
  const { data: memberships, error } = ownedIds.length
    ? await client.from("memberships").select("organization_id").in("organization_id", ownedIds)
    : { data: [], error: null };
  if (error) throw error;

  const sizes = new Map<string, number>();
  for (const { organization_id } of memberships) {
    sizes.set(organization_id, (sizes.get(organization_id) ?? 0) + 1);
  }
  const blocking = organizations
    .filter((item) => item.role === "owner" && (sizes.get(item.id) ?? 0) > 1)
    .map((item) => item.name);
  const ownedAlone = organizations
    .filter((item) => item.role === "owner" && (sizes.get(item.id) ?? 0) <= 1)
    .map((item) => item.id);

  return {
    user: { name: user.name, email: user.email },
    organizations,
    invitations,
    blocking,
    ownedAlone,
  };
}
