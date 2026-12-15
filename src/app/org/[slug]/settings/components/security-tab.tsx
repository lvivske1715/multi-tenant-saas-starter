"use client";

import { useState } from "react";
import type { SyntheticEvent } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { readFormString, GENERIC_ERROR } from "@/lib/helpers";
import { newPasswordSchema } from "@/lib/schemas";
import { PASSWORD_MIN_LENGTH } from "@/lib/password";
import { useSupabase } from "@/lib/supabase/browser";

import { HINT, SettingsRow, SettingsSection } from "./settings-section";

export function SecurityTab() {
  const client = useSupabase();
  const notify = useToast();
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [pending, setPending] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function save(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = readFormString(data, "password");
    const confirm = readFormString(data, "confirm");
    const parsed = newPasswordSchema.safeParse(password);
    const next: typeof errors = {};
    if (!parsed.success) next.password = parsed.error.issues[0]?.message;
    else if (confirm !== password) next.confirm = "The passwords do not match.";
    setErrors(next);
    if (next.password || next.confirm) return;

    setPending(true);
    const { error } = await client.auth.updateUser({ password });
    if (error) {
      setPending(false);
      setErrors({
        form:
          error.code === "same_password"
            ? "Choose a password you have not used before."
            : error.code === "weak_password"
              ? "Choose a stronger password."
              : GENERIC_ERROR,
      });
      return;
    }
    await client.auth.signOut({ scope: "others" });
    setPending(false);
    form.reset();
    notify("Password updated", "success", "Other devices were signed out.");
  }

  async function signOutOthers() {
    setSigningOut(true);
    const { error } = await client.auth.signOut({ scope: "others" });
    setSigningOut(false);
    if (error) notify("Couldn’t sign out other devices", "error", GENERIC_ERROR);
    else notify("Other devices signed out", "success");
  }

  return (
    <>
      <SettingsSection title="Password" description="Changing it signs you out on other devices.">
        <form onSubmit={(event) => void save(event)} noValidate>
          {errors.form ? <Alert>{errors.form}</Alert> : null}
          <SettingsRow label="New password" htmlFor="new-password">
            <Input
              id="new-password"
              name="password"
              type="password"
              compact
              autoComplete="new-password"
              aria-invalid={errors.password ? true : undefined}
            />
            {errors.password ? (
              <FieldError>{errors.password}</FieldError>
            ) : (
              <span className={HINT}>At least {PASSWORD_MIN_LENGTH} characters.</span>
            )}
          </SettingsRow>
          <SettingsRow label="Repeat new password" htmlFor="confirm-password">
            <Input
              id="confirm-password"
              name="confirm"
              type="password"
              compact
              autoComplete="new-password"
              aria-invalid={errors.confirm ? true : undefined}
            />
            {errors.confirm ? <FieldError>{errors.confirm}</FieldError> : null}
          </SettingsRow>
          <SettingsRow label="">
            <div>
              <Button type="submit" size="page" className="font-medium" disabled={pending}>
                {pending ? "Updating..." : "Update password"}
              </Button>
            </div>
          </SettingsRow>
        </form>
      </SettingsSection>

      <SettingsSection title="Sessions" description="Devices where you are signed in.">
        <SettingsRow label="This browser" labelClassName="font-medium">
          <span className={HINT}>Active now.</span>
        </SettingsRow>
        <SettingsRow label="Other devices" bordered labelClassName="font-medium">
          <div className="flex items-center justify-between gap-3">
            <span className={HINT}>Signed in elsewhere</span>
            <Button
              variant="outline"
              size="page"
              className="font-medium"
              disabled={signingOut}
              onClick={() => void signOutOthers()}
            >
              {signingOut ? "Signing out..." : "Sign out everywhere else"}
            </Button>
          </div>
        </SettingsRow>
      </SettingsSection>
    </>
  );
}
