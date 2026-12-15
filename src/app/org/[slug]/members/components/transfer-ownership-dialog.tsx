"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { firstName, getPgErrorMessage } from "@/lib/helpers";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useToast } from "@/components/ui/toast";
import { cx } from "@/lib/cx";
import { ROLE_LABEL } from "@/lib/team";
import type { Role } from "@/lib/team";
import { useSupabase } from "@/lib/supabase/browser";

export interface TransferCandidate {
  userId: string;
  label: string;
  email: string;
  role: Role;
}

export function TransferOwnershipDialog({
  open,
  onClose,
  organizationId,
  candidates,
}: {
  open: boolean;
  onClose: () => void;
  organizationId: string;
  candidates: TransferCandidate[];
}) {
  const router = useRouter();
  const client = useSupabase();
  const notify = useToast();
  const [selected, setSelected] = useState(candidates[0]?.userId ?? "");
  const target = candidates.find((candidate) => candidate.userId === selected) ?? candidates[0];
  const first = target ? firstName(target.label) : "";

  async function transfer() {
    if (!target) return null;
    const { error } = await client.rpc("transfer_ownership", {
      organization_id: organizationId,
      user_id: target.userId,
    });
    if (error) return getPgErrorMessage(error);
    notify("Ownership transferred", "success", `${target.label} is now the owner.`);
    router.refresh();
    return null;
  }

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      width="max-w-[500px]"
      title="Transfer ownership"
      description="The new owner controls billing and can delete the organization. You stay on as an admin."
      confirmLabel={`Make ${first} the owner`}
      pendingLabel="Transferring..."
      onConfirm={transfer}
    >
      <div className="flex flex-col gap-2">
        <span id="to-label" className="text-[14px] font-medium">
          New owner
        </span>
        <div
          role="radiogroup"
          aria-labelledby="to-label"
          className="flex flex-col overflow-hidden rounded-[10px] border border-border"
        >
          {candidates.map((candidate, index) => {
            const on = candidate.userId === (target?.userId ?? "");
            return (
              <button
                key={candidate.userId}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setSelected(candidate.userId);
                }}
                className={cx(
                  "flex w-full items-center gap-3 px-3.5 py-3 text-left",
                  on ? "bg-muted" : "bg-card",
                  index > 0 && "border-t border-border",
                )}
              >
                <span
                  className={cx(
                    "box-border size-4 shrink-0 rounded-full",
                    on ? "border-[5px] border-primary" : "border-[1.5px] border-[#A3ABB3]",
                  )}
                />
                <span className="flex flex-1 flex-col">
                  <span className="text-[14px] font-medium">{candidate.label}</span>
                  <span className="text-[13px] text-muted-foreground">{candidate.email}</span>
                </span>
                <span className="text-[13px] text-muted-foreground">
                  {ROLE_LABEL[candidate.role]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </ConfirmDialog>
  );
}
