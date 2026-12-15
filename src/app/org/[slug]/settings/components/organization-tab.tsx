"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SyntheticEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { readFormString, getPgErrorMessage } from "@/lib/helpers";
import { organizationNameSchema, slugSchema } from "@/lib/schemas";
import { canManage } from "@/lib/team";
import { orgPath } from "@/lib/routes";
import { useSupabase } from "@/lib/supabase/browser";
import type { MyOrganization } from "@/server/organizations";

import { TransferOwnershipDialog } from "../../members/components/transfer-ownership-dialog";
import type { TransferCandidate } from "../../members/components/transfer-ownership-dialog";
import { DeleteOrganizationDialog } from "./delete-dialogs";
import type { DeleteCounts } from "./delete-dialogs";
import { HINT, SettingsRow, SettingsSection } from "./settings-section";

export function OrganizationTab({
  organization,
  owner,
  candidates,
  counts,
}: {
  organization: MyOrganization;
  owner: { name: string; email: string } | null;
  candidates: TransferCandidate[];
  counts: DeleteCounts;
}) {
  const router = useRouter();
  const client = useSupabase();
  const notify = useToast();
  const editable = canManage(organization.role);
  const isOwner = organization.role === "owner";

  const [errors, setErrors] = useState<{ name?: string; slug?: string; form?: string }>({});
  const [dialog, setDialog] = useState<"transfer" | "delete" | null>(null);

  async function save(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = readFormString(data, "name");
    const slug = readFormString(data, "slug").toLowerCase();
    const parsedName = organizationNameSchema.safeParse(name);
    const parsedSlug = slugSchema.safeParse(slug);
    const next: typeof errors = {};
    if (!parsedName.success) next.name = parsedName.error.issues[0]?.message;
    if (!parsedSlug.success) next.slug = parsedSlug.error.issues[0]?.message;
    setErrors(next);
    if (!parsedName.success || !parsedSlug.success) return;
    if (parsedName.data === organization.name && slug === organization.slug) return;

    const { error } = await client
      .from("organizations")
      .update({ name: parsedName.data, slug })
      .eq("id", organization.id);

    if (error) {
      if (error.code === "23505") setErrors({ slug: getPgErrorMessage(error) });
      else {
        setErrors({ form: getPgErrorMessage(error) });
        notify("Couldn’t save changes", "error", getPgErrorMessage(error));
      }
      return;
    }
    notify("Changes saved", "success", `Organization name updated to ${parsedName.data}.`);
    if (slug !== organization.slug) router.replace(orgPath(slug, "settings"));
    router.refresh();
  }

  return (
    <>
      <SettingsSection
        title="Organization details"
        description={`Everyone in ${organization.name} sees these. Owners and admins can change them.`}
      >
        <form
          id="settings-form"
          onSubmit={(event) => void save(event)}
          onReset={() => {
            setErrors({});
          }}
          noValidate
        >
          {errors.form ? <Alert>{errors.form}</Alert> : null}
          <SettingsRow label="Name" htmlFor="s-name">
            <Input
              id="s-name"
              name="name"
              compact
              defaultValue={organization.name}
              disabled={!editable}
              aria-invalid={errors.name ? true : undefined}
            />
            {errors.name ? <FieldError>{errors.name}</FieldError> : null}
          </SettingsRow>
          <SettingsRow label="Address" htmlFor="s-slug">
            <div className="flex h-[42px] overflow-hidden rounded-md border border-input">
              <span className="flex items-center border-r border-input bg-muted px-3 text-[14px] text-muted-foreground">
                /org/
              </span>
              <input
                id="s-slug"
                name="slug"
                defaultValue={organization.slug}
                disabled={!editable}
                aria-invalid={errors.slug ? true : undefined}
                className="min-w-0 flex-1 bg-card px-3 text-[14px] outline-none disabled:bg-background disabled:text-muted-foreground"
              />
            </div>
            {errors.slug ? (
              <FieldError>{errors.slug}</FieldError>
            ) : (
              <span className={HINT}>Links saved with the old address stop working.</span>
            )}
          </SettingsRow>
        </form>
      </SettingsSection>

      <SettingsSection
        title="Ownership"
        description="There is always exactly one owner. Only the owner manages billing."
      >
        <SettingsRow label="Owner" labelClassName="basis-[200px]">
          <div className="flex items-center justify-between gap-3">
            <span className="flex flex-col text-[14px]">
              <span className="font-medium">{owner?.name ?? "Unknown"}</span>
              {owner ? <span className={HINT}>{owner.email}</span> : null}
            </span>
            {isOwner ? (
              <Button
                variant="outline"
                size="page"
                className="font-medium"
                disabled={candidates.length === 0}
                onClick={() => {
                  setDialog("transfer");
                }}
              >
                Transfer
              </Button>
            ) : null}
          </div>
          {isOwner && candidates.length === 0 ? (
            <span className={HINT}>
              Invite someone first. Ownership goes to an existing member.
            </span>
          ) : null}
        </SettingsRow>
      </SettingsSection>

      <SettingsSection
        title="Delete organization"
        description="Removes all projects and members and cancels the subscription. This cannot be undone."
      >
        <SettingsRow label="Owner only">
          <div>
            <Button
              variant="outline"
              size="page"
              disabled={!isOwner}
              className="border-destructive-border font-medium text-destructive"
              onClick={() => {
                setDialog("delete");
              }}
            >
              Delete organization
            </Button>
          </div>
        </SettingsRow>
      </SettingsSection>

      <TransferOwnershipDialog
        open={dialog === "transfer"}
        onClose={() => {
          setDialog(null);
        }}
        organizationId={organization.id}
        candidates={candidates}
      />
      <DeleteOrganizationDialog
        open={dialog === "delete"}
        onClose={() => {
          setDialog(null);
        }}
        organization={organization}
        counts={counts}
      />
    </>
  );
}
