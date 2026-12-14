"use client";

import { useActionState } from "react";

import { resendEmailAction } from "../actions";
import { initialState } from "../form-state";
import { FormError } from "./form-error";
import { SubmitButton } from "./submit-button";

export function ResendForm({ email, type }: { email: string; type: string }) {
  const [state, action] = useActionState(resendEmailAction, initialState);

  return (
    <form action={action} className="flex flex-col gap-3">
      <FormError state={state} />
      <input type="hidden" name="email" value={email} />
      <input type="hidden" name="type" value={type} />
      <SubmitButton variant="outline" pendingLabel="Sending...">
        {state.sent ? "Sent. Send again" : "Send again"}
      </SubmitButton>
    </form>
  );
}
