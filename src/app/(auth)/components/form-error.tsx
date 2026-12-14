import { Alert } from "@/components/ui/alert";

import { errorMessages } from "../form-state";
import type { FormState } from "../form-state";

export function FormError({ state }: { state: FormState }) {
  if (!state.error) return null;
  return <Alert>{errorMessages[state.error]}</Alert>;
}
