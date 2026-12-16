"use client";

import { useRouter } from "next/navigation";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { getPgErrorMessage } from "@/lib/helpers";
import { useSupabase } from "@/lib/supabase/browser";

export function DeleteProjectDialog({
  open,
  onClose,
  project,
  organizationName,
  total,
  limit,
}: {
  open: boolean;
  onClose: () => void;
  project: { id: string; name: string };
  organizationName: string;
  total: number;
  limit: number | null;
}) {
  const router = useRouter();
  const client = useSupabase();
  const notify = useToast();

  async function remove() {
    const { error } = await client.from("projects").delete().eq("id", project.id);
    if (error) return getPgErrorMessage(error);
    notify("Project deleted");
    router.refresh();
    return null;
  }

  const after =
    limit === null
      ? ""
      : ` The slot is freed right away: ${String(total - 1)} of ${String(limit)} projects after this.`;

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={`Delete ${project.name}?`}
      description={`It disappears for everyone in ${organizationName} and cannot be restored.${after}`}
      confirmLabel="Delete project"
      pendingLabel="Deleting..."
      danger
      onConfirm={remove}
    />
  );
}
