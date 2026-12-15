"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SyntheticEvent } from "react";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { cx } from "@/lib/cx";
import {
  expiresIn,
  formatDate,
  readFormString,
  GENERIC_ERROR,
  getPgErrorMessage,
} from "@/lib/helpers";
import { personNameSchema } from "@/lib/schemas";
import { ROLE_LABEL } from "@/lib/team";
import { invitePath } from "@/lib/routes";
import { useSupabase } from "@/lib/supabase/browser";
import type { MyInvitation, MyOrganization } from "@/server/organizations";

import { DeleteAccountDialog } from "./delete-dialogs";
import { HINT, SettingsRow, SettingsSection } from "./settings-section";

function Badge({ name, dashed = false }: { name: string; dashed?: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        "flex size-7 shrink-0 items-center justify-center rounded-[7px] text-[12px] font-semibold",
        dashed
          ? "border border-dashed border-[#A3ABB3] bg-card text-foreground"
          : "bg-primary text-primary-foreground",
      )}
    >
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function ProfileTab({
  user,
  organizations,
  invitations,
  blocking,
  ownedAlone,
}: {
  user: { name: string | null; email: string };
  organizations: MyOrganization[];
  invitations: MyInvitation[];
  blocking: string[];
  ownedAlone: string[];
}) {
  const router = useRouter();
  const client = useSupabase();
  const notify = useToast();
  const [nameError, setNameError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [leaving, setLeaving] = useState<MyOrganization | null>(null);

  async function save(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = personNameSchema.safeParse(
      readFormString(new FormData(event.currentTarget), "name"),
    );
    setNameError(parsed.success ? null : (parsed.error.issues[0]?.message ?? null));
    setFormError(null);
    if (!parsed.success || parsed.data === (user.name ?? "")) return;

    const { error } = await client.auth.updateUser({ data: { name: parsed.data } });
    if (!error) await client.auth.refreshSession();
    if (error) {
      setFormError(GENERIC_ERROR);
      notify("Couldn’t save changes", "error", GENERIC_ERROR);
      return;
    }
    notify("Changes saved", "success", "Your name was updated.");
    router.refresh();
  }

  async function leave() {
    if (!leaving) return null;
    const { error } = await client.rpc("leave_organization", { organization_id: leaving.id });
    if (error) return getPgErrorMessage(error);
    notify("You left the organization", "info", leaving.name);
    router.push("/app");
    router.refresh();
    return null;
  }

  return (
    <>
      <SettingsSection
        title="Profile"
        description="Your name as people see it in every organization you belong to."
      >
        <form
          id="settings-form"
          onSubmit={(event) => void save(event)}
          onReset={() => {
            setNameError(null);
          }}
          noValidate
        >
          {formError ? <Alert>{formError}</Alert> : null}
          <SettingsRow label="Full name" htmlFor="p-name">
            <Input
              id="p-name"
              name="name"
              compact
              autoComplete="name"
              defaultValue={user.name ?? ""}
              aria-invalid={nameError ? true : undefined}
            />
            {nameError ? <FieldError>{nameError}</FieldError> : null}
          </SettingsRow>
          <SettingsRow label="Email" htmlFor="p-email">
            <Input id="p-email" compact value={user.email} readOnly />
            <span className={HINT}>You sign in with this address. It cannot be changed here.</span>
          </SettingsRow>
        </form>
      </SettingsSection>

      <SettingsSection
        title="Organizations"
        description="Where you are a member, and invitations waiting for you."
      >
        {organizations.map((organization, index) => (
          <SettingsRow
            key={organization.id}
            bordered={index > 0}
            labelClassName="flex items-center gap-2.5 font-medium"
            label={
              <>
                <Badge name={organization.name} />
                {organization.name}
              </>
            }
          >
            <div className="flex items-center justify-between gap-3">
              <span className={HINT}>
                {organization.role === "owner"
                  ? ownedAlone.includes(organization.id)
                    ? "Owner. Delete the organization to leave."
                    : "Owner. Transfer ownership to leave."
                  : `${ROLE_LABEL[organization.role]} since ${formatDate(organization.joinedAt)}`}
              </span>
              {organization.role === "owner" ? null : (
                <Button
                  variant="outline"
                  size="sm"
                  className="font-medium"
                  onClick={() => {
                    setLeaving(organization);
                  }}
                >
                  Leave
                </Button>
              )}
            </div>
          </SettingsRow>
        ))}
        {invitations.map((invitation) => (
          <SettingsRow
            key={invitation.id}
            bordered
            labelClassName="flex items-center gap-2.5 font-medium"
            label={
              <>
                <Badge name={invitation.organizationName} dashed />
                {invitation.organizationName}
              </>
            }
          >
            <div className="flex items-center justify-between gap-3">
              <span className={HINT}>
                Invited as {ROLE_LABEL[invitation.role]}, expires{" "}
                {expiresIn(invitation.expiresAt).toLowerCase()}
              </span>
              <Link
                href={invitePath(invitation.id)}
                className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-[13px] font-medium text-primary-foreground hover:bg-primary/90"
              >
                Review invitation
              </Link>
            </div>
          </SettingsRow>
        ))}
      </SettingsSection>

      <SettingsSection
        title="Delete account"
        description={
          blocking.length > 0
            ? `Available once you hand over the organizations you own. Transfer ownership of ${blocking.join(", ")} first.`
            : "Deletes your account and any organization where you are the only member."
        }
      >
        <SettingsRow label="Your account">
          <div>
            <Button
              variant="outline"
              size="page"
              disabled={blocking.length > 0}
              className="border-destructive-border font-medium text-destructive disabled:border-input disabled:text-[#8A949C]"
              onClick={() => {
                setDeleting(true);
              }}
            >
              Delete account
            </Button>
          </div>
        </SettingsRow>
      </SettingsSection>

      <DeleteAccountDialog
        open={deleting}
        onClose={() => {
          setDeleting(false);
        }}
        email={user.email}
      />
      <ConfirmDialog
        open={leaving !== null}
        onClose={() => {
          setLeaving(null);
        }}
        title={`Leave ${leaving?.name ?? ""}?`}
        description="You lose access right away. An owner or admin can invite you again."
        confirmLabel="Leave organization"
        pendingLabel="Leaving..."
        danger
        onConfirm={leave}
      />
    </>
  );
}
