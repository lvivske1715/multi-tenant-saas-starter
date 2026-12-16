import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Tabs } from "@/components/ui/tabs";
import { displayName } from "@/lib/helpers";
import { canManage, getPlanName, getSeatLimit } from "@/lib/team";
import { orgPath } from "@/lib/routes";
import { getOrganizationBySlug, getOrganizationPlan } from "@/server/organizations";
import { requireUser } from "@/server/require-user";

import { SeatMeter } from "../components/seat-meter";
import { InviteButton } from "./components/invite-dialog";
import { MembersTable, PendingTable } from "./components/tables";

export const metadata: Metadata = { title: "Members" };

export default async function MembersPage({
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

  const manager = canManage(organization.role);
  const now = new Date().toISOString();
  const nowMs = new Date(now).getTime();

  const [membersResult, invitationsResult, { plan }] = await Promise.all([
    client.rpc("organization_members", { organization_id: organization.id }),
    manager
      ? client
          .from("invitations")
          .select("id, email, role, invited_by, created_at, expires_at")
          .eq("organization_id", organization.id)
          .is("accepted_at", null)
          .is("declined_at", null)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    getOrganizationPlan(client, organization.id),
  ]);
  if (membersResult.error) throw membersResult.error;
  if (invitationsResult.error) throw invitationsResult.error;

  const members = membersResult.data;
  const invitations = invitationsResult.data;
  const activeInvitations = invitations.filter((invitation) => invitation.expires_at > now);
  const limit = getSeatLimit(plan);
  const owner = members.find((member) => member.role === "owner");
  const inviterName = (id: string | null) => {
    const inviter = members.find((member) => member.user_id === id);
    return inviter ? displayName(inviter) : "Former member";
  };
  const active = manager && tab === "pending" ? "pending" : "members";

  return (
    <div className="flex max-w-[1000px] flex-col gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <h1 className="text-[24px] leading-tight font-semibold tracking-tight lg:text-[28px]">
            Members
          </h1>
          <p className="text-[14px] text-muted-foreground lg:text-[15px]">
            People in {organization.name} and what they can do here.
          </p>
        </div>
        {manager ? (
          <InviteButton
            organizationId={organization.id}
            knownEmails={[
              ...members.map((member) => member.email.toLowerCase()),
              ...activeInvitations.map((invitation) => invitation.email),
            ]}
            members={members.length}
            pending={activeInvitations.length}
            limit={limit}
            planName={getPlanName(plan)}
            viewerIsOwner={organization.role === "owner"}
            ownerName={owner ? displayName(owner) : "the owner"}
          />
        ) : null}
      </div>

      <SeatMeter
        members={members.length}
        pending={activeInvitations.length}
        limit={limit}
        planName={getPlanName(plan)}
      />

      <section className="rounded-xl border border-border bg-card">
        {manager ? (
          <Tabs
            active={active}
            className="px-6"
            items={[
              {
                id: "members",
                label: "Members",
                href: orgPath(slug, "members"),
                count: members.length,
              },
              {
                id: "pending",
                label: "Pending invitations",
                href: orgPath(slug, "members?tab=pending"),
                count: invitations.length,
              },
            ]}
          />
        ) : null}
        {active === "members" ? (
          <MembersTable
            members={members}
            organization={organization}
            viewer={{ id: user.id, role: organization.role }}
          />
        ) : (
          <PendingTable invitations={invitations} inviterName={inviterName} now={nowMs} />
        )}
      </section>

      <p className="max-w-[640px] text-[13px] text-muted-foreground">
        Admins manage members and invitations. Only the owner can change billing, transfer ownership
        or delete the organization.
      </p>
    </div>
  );
}
