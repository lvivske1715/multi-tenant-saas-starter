"use client";

import { useRouter } from "next/navigation";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { pluralize, GENERIC_ERROR } from "@/lib/helpers";
import { callFunction, useSupabase } from "@/lib/supabase/browser";

export interface DeleteCounts {
  projects: number;
  members: number;
  pendingInvitations: number;
  paidPlan: string | null;
}

export function DeleteOrganizationDialog({
  open,
  onClose,
  organization,
  counts,
}: {
  open: boolean;
  onClose: () => void;
  organization: { id: string; name: string };
  counts: DeleteCounts;
}) {
  const router = useRouter();
  const client = useSupabase();

  async function remove() {
    const result = await callFunction(client, "delete-organization", {
      organization_id: organization.id,
      confirm_name: organization.name,
    });
    if (!result.ok) {
      return "The organization was not deleted. Its subscription could not be cancelled or the request failed. Try again.";
    }
    router.push("/app");
    router.refresh();
    return null;
  }

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      width="max-w-[500px]"
      title={`Delete ${organization.name}?`}
      confirmLabel="Delete organization"
      pendingLabel="Deleting..."
      danger
      confirmText={organization.name}
      onConfirm={remove}
    >
      <ul className="flex list-disc flex-col gap-1.5 pl-[18px] text-[14px] leading-[1.45] text-muted-foreground">
        <li>
          {counts.projects} {pluralize(counts.projects, "project is", "projects are")} deleted for
          good.
        </li>
        <li>
          {counts.members} {pluralize(counts.members, "member", "members")} and{" "}
          {counts.pendingInvitations}{" "}
          {pluralize(counts.pendingInvitations, "pending invitation", "pending invitations")} lose
          access.
        </li>
        {counts.paidPlan ? (
          <li>
            The {counts.paidPlan} subscription is canceled today. No refund for the current period.
          </li>
        ) : null}
      </ul>
    </ConfirmDialog>
  );
}

export function DeleteAccountDialog({
  open,
  onClose,
  email,
}: {
  open: boolean;
  onClose: () => void;
  email: string;
}) {
  const router = useRouter();
  const client = useSupabase();

  async function remove() {
    const result = await callFunction(client, "delete-account", {});
    if (!result.ok) {
      const data = result.data as { organizations?: { name: string }[] } | null;
      if (result.status === 409 && data?.organizations?.length) {
        const names = data.organizations.map((organization) => organization.name).join(", ");
        return `Transfer ownership of ${names} before deleting your account.`;
      }
      return GENERIC_ERROR;
    }
    await client.auth.signOut();
    router.push("/sign-in");
    router.refresh();
    return null;
  }

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title="Delete account"
      description="Your account and the organizations where you are the only member will be deleted permanently."
      confirmLabel="Delete account"
      pendingLabel="Deleting..."
      danger
      confirmText={email}
      onConfirm={remove}
    />
  );
}
