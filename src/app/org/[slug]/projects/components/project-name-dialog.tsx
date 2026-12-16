"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SyntheticEvent } from "react";
import { z } from "zod";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogActions } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { GENERIC_ERROR, getPgErrorMessage } from "@/lib/helpers";
import { orgPath } from "@/lib/routes";
import { useSupabase } from "@/lib/supabase/browser";

const NAME_MAX = 80;
const NAME_MESSAGE = `Enter a name, up to ${String(NAME_MAX)} characters.`;

const projectNameSchema = z
  .string()
  .trim()
  .min(1, NAME_MESSAGE)
  .max(NAME_MAX, NAME_MESSAGE)
  .refine((value) => !/\p{C}/u.test(value), "Remove special characters from the name.");

type Props =
  | {
      mode: "create";
      organizationId: string;
      slug: string;
      total: number;
      limit: number | null;
    }
  | { mode: "rename"; project: { id: string; name: string } };

export function ProjectNameDialog({
  open,
  onClose,
  organizationName,
  ...props
}: Props & { open: boolean; onClose: () => void; organizationName: string }) {
  const router = useRouter();
  const client = useSupabase();
  const notify = useToast();
  const [draft, setDraft] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<{ text: string; limit: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const rename = props.mode === "rename";
  const value = draft ?? (props.mode === "rename" ? props.project.name : "");

  function close() {
    setDraft(null);
    setFieldError(null);
    setError(null);
    onClose();
  }

  async function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = projectNameSchema.safeParse(value);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? NAME_MESSAGE);
      return;
    }
    setFieldError(null);
    setError(null);
    setBusy(true);

    if (props.mode === "create") {
      const { error: failure } = await client
        .from("projects")
        .insert({ organization_id: props.organizationId, name: parsed.data });
      setBusy(false);
      if (failure) {
        setError({
          text: getPgErrorMessage(failure),
          limit: failure.code === "PL001",
        });
        return;
      }
      notify("Project created");
    } else {
      const { data, error: failure } = await client
        .from("projects")
        .update({ name: parsed.data })
        .eq("id", props.project.id)
        .select("id");
      setBusy(false);
      if (failure) {
        setError({ text: getPgErrorMessage(failure), limit: false });
        return;
      }
      if (data.length === 0) {
        setError({ text: GENERIC_ERROR, limit: false });
        return;
      }
      notify("Project renamed");
    }

    router.refresh();
    close();
  }

  const footnote =
    props.mode === "create" && props.limit !== null
      ? `${String(props.total + 1)} of ${String(props.limit)} after this one`
      : `Up to ${String(NAME_MAX)} characters.`;

  return (
    <Dialog
      open={open}
      onClose={close}
      width="max-w-[480px]"
      title={rename ? "Rename project" : "New project"}
      description={
        rename
          ? `The new name shows for everyone in ${organizationName}.`
          : `Everyone in ${organizationName} will see it.`
      }
      footer={
        <>
          <span className="text-[13px] text-muted-foreground">{footnote}</span>
          <DialogActions>
            <Button variant="ghost" size="page" disabled={busy} onClick={close}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="project-name-form"
              size="page"
              className="font-medium"
              disabled={busy}
            >
              {busy ? "Saving..." : rename ? "Save name" : "Create project"}
            </Button>
          </DialogActions>
        </>
      }
    >
      <form id="project-name-form" onSubmit={(event) => void submit(event)} className="contents">
        {error ? (
          <Alert>
            {error.text}
            {error.limit && props.mode === "create" ? (
              <>
                {" "}
                <Link href={orgPath(props.slug, "billing")} className="font-medium underline">
                  See plans
                </Link>
              </>
            ) : null}
          </Alert>
        ) : null}
        <div className="flex flex-col gap-2">
          <div className="flex justify-between text-[14px]">
            <Label htmlFor="project-name" className="text-[14px]">
              Name
            </Label>
            <span className="text-[13px] text-muted-foreground">
              {String(value.length)} / {String(NAME_MAX)}
            </span>
          </div>
          <Input
            id="project-name"
            compact
            autoFocus
            autoComplete="off"
            maxLength={NAME_MAX}
            placeholder="For example, Spring catalogue"
            value={value}
            aria-invalid={fieldError ? true : undefined}
            aria-describedby={fieldError ? "project-name-error" : undefined}
            onChange={(event) => {
              setDraft(event.target.value);
            }}
          />
          {fieldError ? <FieldError id="project-name-error">{fieldError}</FieldError> : null}
        </div>
      </form>
    </Dialog>
  );
}
