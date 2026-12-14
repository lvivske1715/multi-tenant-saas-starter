import type { Metadata } from "next";

import { AuthCard } from "../components/auth-card";
import { SignUpForm } from "../components/sign-up-form";
import { TextLink } from "../components/text-link";

export const metadata: Metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <>
      <AuthCard title="Create your account" description="Start with your work email.">
        <SignUpForm />
      </AuthCard>
      <p className="text-[14px] text-muted-foreground">
        Already have an account? <TextLink href="/sign-in">Sign in</TextLink>
      </p>
    </>
  );
}
