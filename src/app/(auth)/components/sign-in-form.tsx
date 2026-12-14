"use client";

import { useActionState } from "react";

import { signInAction } from "../actions";
import { initialState } from "../form-state";
import { Field } from "./field";
import { FormError } from "./form-error";
import { SubmitButton } from "./submit-button";
import { TextLink } from "./text-link";

export function SignInForm({ next }: { next: string }) {
  const [state, action] = useActionState(signInAction, initialState);

  return (
    <form action={action} className="flex flex-col gap-4" noValidate>
      <FormError state={state} />
      <input type="hidden" name="next" value={next} />
      <Field
        label="Email"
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
        autoComplete="current-password"
        error={state.fieldErrors?.password}
        action={
          <TextLink href="/forgot-password" className="text-[13px]">
            Forgot password?
          </TextLink>
        }
      />
      <SubmitButton pendingLabel="Signing in...">Sign in</SubmitButton>
    </form>
  );
}
