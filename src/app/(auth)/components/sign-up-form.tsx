"use client";

import { useActionState } from "react";

import { PASSWORD_MIN_LENGTH } from "@/lib/password";

import { signUpAction } from "../actions";
import { initialState } from "../form-state";
import { Field } from "./field";
import { FormError } from "./form-error";
import { SubmitButton } from "./submit-button";

export function SignUpForm() {
  const [state, action] = useActionState(signUpAction, initialState);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormError state={state} />
      <Field
        label="Full name"
        name="name"
        autoComplete="name"
        required
        defaultValue={state.name}
        error={state.fieldErrors?.name}
      />
      <Field
        label="Work email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@company.com"
        required
        defaultValue={state.email}
        error={state.fieldErrors?.email}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        hint={`At least ${String(PASSWORD_MIN_LENGTH)} characters.`}
        error={state.fieldErrors?.password}
      />
      <SubmitButton pendingLabel="Creating account...">Create account</SubmitButton>
    </form>
  );
}
