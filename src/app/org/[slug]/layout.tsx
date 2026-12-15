import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { getPlanName } from "@/lib/team";
import {
  getMyInvitations,
  getMyOrganizations,
  getOrganizationBySlug,
  getOrganizationPlan,
} from "@/server/organizations";
import { requireUser } from "@/server/require-user";

import { MobileNav } from "./components/mobile-nav";
import { RememberOrg } from "./components/remember-org";
import { Sidebar } from "./components/sidebar";

export default async function OrganizationLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { client, user } = await requireUser();

  const organization = await getOrganizationBySlug(client, user.id, slug);
  if (!organization) notFound();

  const [organizations, invitations, { plan, trialing }] = await Promise.all([
    getMyOrganizations(client, user.id),
    getMyInvitations(client, user.email),
    getOrganizationPlan(client, organization.id),
  ]);

  const shell = {
    current: organization,
    planLabel: `${getPlanName(plan)} plan${trialing ? ", trial" : ""}`,
    organizations,
    invitations,
    user: { name: user.name, email: user.email },
  };

  return (
    <div className="min-h-dvh lg:flex">
      <RememberOrg slug={organization.slug} />
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-r border-border bg-card lg:block">
        <Sidebar {...shell} />
      </aside>
      <div className="min-w-0 flex-1">
        <MobileNav {...shell} />
        <main className="w-full px-4 py-5 lg:px-12 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
