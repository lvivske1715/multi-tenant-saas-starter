import type { Metadata } from "next";

import { Alert } from "@/components/ui/alert";

import { AuthCard } from "../components/auth-card";
import { ForgotPasswordForm } from "../components/forgot-password-form";
import { TextLink } from "../components/text-link";
import { errorMessages } from "../form-state";

export const metadata: Metadata = { title: "Reset password" };

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <>
      <AuthCard
        title="Reset your password"
        description="Enter your email and we will send you a link to set a new one."
      >
        {error === "invalid_link" ? <Alert>{errorMessages.invalid_link}</Alert> : null}
        <ForgotPasswordForm />
      </AuthCard>
      <p className="text-[14px] text-muted-foreground">
        <TextLink href="/sign-in">Back to sign in</TextLink>
      </p>
    </>
  );
}
