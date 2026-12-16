"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { firstName, getPgErrorMessage } from "@/lib/helpers";
import { CheckIcon, ChevronIcon, ChevronUpIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { RoleBadge } from "@/components/badges";
import { Menu } from "@/components/ui/menu";
import { useToast } from "@/components/ui/toast";
import { cx } from "@/lib/cx";
import { canManage, ROLE_LABEL } from "@/lib/team";
import type { Role } from "@/lib/team";
import { useSupabase } from "@/lib/supabase/browser";

const CHOICES = [
  { role: "admin", description: "Manages members and invitations and reads the audit log." },
  { role: "member", description: "Works with projects. Cannot manage people or billing." },
] as const;

export function RoleMenu({
  organizationId,
  organizationName,
  viewer,
  member,
}: {
  organizationId: string;
  organizationName: string;
  viewer: { id: string; role: Role };
  member: { userId: string; label: string; role: Role };
}) {
  const router = useRouter();
  const client = useSupabase();
  const notify = useToast();
  const [dialog, setDialog] = useState<"remove" | "leave" | null>(null);

  const isSelf = member.userId === viewer.id;
  const canChangeRole = canManage(viewer.role) && !isSelf && member.role !== "owner";
  const canLeave = isSelf && viewer.role !== "owner";
  const first = firstName(member.label);

  if (!canChangeRole && !canLeave) return <RoleBadge role={member.role} />;

  async function changeRole(role: "admin" | "member") {
    const { error } = await client.rpc("change_member_role", {
      organization_id: organizationId,
      user_id: member.userId,
      role,
    });
    if (error) notify("You can’t change roles", "warning", getPgErrorMessage(error));
    else {
      notify("Role updated", "success", `${member.label} is now ${ROLE_LABEL[role]}.`);
      router.refresh();
    }
  }

  async function remove() {
    const { error } = await client.rpc("remove_member", {
      organization_id: organizationId,
      user_id: member.userId,
    });
    if (error) return getPgErrorMessage(error);
    notify("Member removed", "info", `${member.label} no longer has access.`);
    router.refresh();
    return null;
  }

  async function leave() {
    const { error } = await client.rpc("leave_organization", { organization_id: organizationId });
    if (error) return getPgErrorMessage(error);
    router.push("/app");
    router.refresh();
    return null;
  }

  return (
    <>
      <Menu
        label={canChangeRole ? `Change role of ${member.label}` : "Your membership"}
        triggerClassName="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-[14px] hover:bg-secondary"
        openTriggerClassName="border-primary"
        menuClassName="w-80 max-w-[calc(100vw-2rem)]"
        trigger={(open) => (
          <>
            {ROLE_LABEL[member.role]}
            <span className="text-muted-foreground">
              {open ? <ChevronUpIcon /> : <ChevronIcon />}
            </span>
          </>
        )}
      >
        {(close) =>
          canChangeRole ? (
            <>
              {CHOICES.map(({ role, description }) => {
                const on = member.role === role;
                return (
                  <button
                    key={role}
                    type="button"
                    role="menuitemradio"
                    aria-checked={on}
                    onClick={() => {
                      close();
                      if (!on) void changeRole(role);
                    }}
                    className={cx(
                      "flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left",
                      on ? "bg-muted" : "hover:bg-secondary",
                    )}
                  >
                    <span className="flex flex-1 flex-col gap-0.5">
                      <span className="text-[14px] font-medium">{ROLE_LABEL[role]}</span>
                      <span className="text-[13px] leading-[1.4] text-muted-foreground">
                        {description}
                      </span>
                    </span>
                    {on ? (
                      <span className="mt-0.5">
                        <CheckIcon />
                      </span>
                    ) : null}
                  </button>
                );
              })}
              <div className="mx-1 my-1.5 h-px bg-border" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  close();
                  setDialog("remove");
                }}
                className="flex min-h-10 w-full items-center rounded-md px-3 text-left text-[14px] font-medium text-destructive hover:bg-secondary"
              >
                Remove from organization
              </button>
            </>
          ) : (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                close();
                setDialog("leave");
              }}
              className="flex min-h-10 w-full items-center rounded-md px-3 text-left text-[14px] font-medium text-destructive hover:bg-secondary"
            >
              Leave organization
            </button>
          )
        }
      </Menu>
      <ConfirmDialog
        open={dialog === "remove"}
        onClose={() => {
          setDialog(null);
        }}
        title={`Remove ${member.label}?`}
        description={`${first} loses access to ${organizationName} right away. Projects ${first} created stay in the organization. The seat becomes free, and you can invite ${first} again later.`}
        confirmLabel="Remove member"
        pendingLabel="Removing..."
        danger
        onConfirm={remove}
      />
      <ConfirmDialog
        open={dialog === "leave"}
        onClose={() => {
          setDialog(null);
        }}
        title={`Leave ${organizationName}?`}
        description="You lose access right away. An owner or admin can invite you again."
        confirmLabel="Leave organization"
        pendingLabel="Leaving..."
        danger
        onConfirm={leave}
      />
    </>
  );
}
