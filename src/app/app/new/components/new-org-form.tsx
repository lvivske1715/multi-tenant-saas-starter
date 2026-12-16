"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { SyntheticEvent } from "react";

import { EmailChips } from "@/components/email-chips";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { callFunction, useSupabase } from "@/lib/supabase/browser";
import { getPgErrorMessage } from "@/lib/helpers";
import { organizationNameSchema, slugSchema, slugify } from "@/lib/schemas";
import { orgPath } from "@/lib/routes";

export function NewOrgForm() {
  const router = useRouter();
  const client = useSupabase();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [emails, setEmails] = useState<string[]>([]);
  const [errors, setErrors] = useState<{ name?: string; slug?: string; form?: string }>({});
  const [pending, setPending] = useState(false);
  const [unsent, setUnsent] = useState<{ slug: string; count: number } | null>(null);

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    if (unsent) {
      router.push(orgPath(unsent.slug, "members"));
      router.refresh();
      return;
    }
    const parsedName = organizationNameSchema.safeParse(name);
    const parsedSlug = slugSchema.safeParse(slug);
    const next: typeof errors = {};
    if (!parsedName.success) next.name = parsedName.error.issues[0]?.message;
    if (!parsedSlug.success) next.slug = parsedSlug.error.issues[0]?.message;
    setErrors(next);
    if (!parsedName.success || !parsedSlug.success) return;

    setPending(true);
    const { error } = await client
      .from("organizations")
      .insert({ name: parsedName.data, slug: parsedSlug.data });
    if (error) {
      setPending(false);
      if (error.code === "23505") setErrors({ slug: getPgErrorMessage(error) });
      else setErrors({ form: getPgErrorMessage(error) });
      return;
    }

    if (emails.length > 0) {
      const { data: created } = await client
        .from("organizations")
        .select("id")
        .eq("slug", parsedSlug.data)
        .single();
      const result = created
        ? await callFunction<{ results: { status: string }[] }>(client, "send-invitation", {
            organizationId: created.id,
            emails,
            role: "member",
          })
        : null;
      const failed = result?.ok
        ? result.data.results.filter((item) => item.status !== "sent").length
        : emails.length;
      if (failed > 0) {
        setPending(false);
        setUnsent({ slug: parsedSlug.data, count: failed });
        return;
      }
    }
    router.push(orgPath(parsedSlug.data));
    router.refresh();
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      noValidate
      className="w-full max-w-[480px] rounded-[14px] border border-border bg-card"
    >
      <div className="flex flex-col gap-1.5 px-7 pt-7">
        <h1 className="text-[22px] leading-7 font-semibold">Create an organization</h1>
        <p className="text-[14px] text-muted-foreground">
          Projects, members and billing live inside it. You can belong to several.
        </p>
      </div>
      <div className="flex flex-col gap-5 px-7 py-6">
        {errors.form ? <Alert>{errors.form}</Alert> : null}
        {unsent ? (
          <Alert>
            {`The organization was created, but ${String(unsent.count)} ${unsent.count === 1 ? "invitation was" : "invitations were"} not sent. Invite them again from Members.`}
          </Alert>
        ) : null}
        <div className="flex flex-col gap-2">
          <Label htmlFor="org-name" className="text-[14px]">
            Name
          </Label>
          <Input
            id="org-name"
            value={name}
            autoComplete="organization"
            placeholder="Northwind Labs"
            aria-invalid={errors.name ? true : undefined}
            onChange={(event) => {
              setName(event.target.value);
              if (!slugTouched) setSlug(slugify(event.target.value));
            }}
          />
          {errors.name ? <FieldError>{errors.name}</FieldError> : null}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="org-slug" className="text-[14px]">
            Address
          </Label>
          <div
            className={`flex h-11 overflow-hidden rounded-md border ${errors.slug ? "border-destructive" : "border-input"}`}
          >
            <span className="flex items-center border-r border-input bg-muted px-3 text-[14px] text-muted-foreground">
              /org/
            </span>
            <input
              id="org-slug"
              value={slug}
              aria-invalid={errors.slug ? true : undefined}
              onChange={(event) => {
                setSlugTouched(true);
                setSlug(event.target.value.toLowerCase());
              }}
              className="min-w-0 flex-1 bg-card px-3 text-[15px] outline-none"
            />
          </div>
          {errors.slug ? <FieldError>{errors.slug}</FieldError> : null}
        </div>
        <EmailChips
          emails={emails}
          onChange={setEmails}
          label="Invite teammates"
          labelHint="Optional"
          helper="Press Enter or comma to add. They join as members."
        />
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-7 py-4">
        <span className="max-w-[210px] text-[13px] text-muted-foreground">
          You become the owner. Ownership can be transferred later.
        </span>
        <Button
          type="submit"
          fullWidth={false}
          disabled={pending}
          className="h-[42px] px-[18px] text-[14px] font-medium"
        >
          {pending ? "Creating..." : unsent ? "Continue" : "Create organization"}
        </Button>
      </div>
    </form>
  );
}
