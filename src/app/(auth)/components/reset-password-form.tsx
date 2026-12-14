"use client";

import { useActionState } from "react";

import { PASSWORD_MIN_LENGTH } from "@/lib/password";

import { updatePasswordAction } from "../actions";
import { initialState } from "../form-state";
import { Field } from "./field";
import { FormError } from "./form-error";
import { SubmitButton } from "./submit-button";

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePasswordAction, initialState);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormError state={state} />
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint={`At least ${String(PASSWORD_MIN_LENGTH)} characters.`}
        error={state.fieldErrors?.password}
      />
      <Field
        label="Repeat password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.confirm}
      />
      <SubmitButton pendingLabel="Saving...">Save password</SubmitButton>
    </form>
  );
}
