import type { Metadata } from "next";
import type { Route } from "next";

import { DEFAULT_NEXT, safeNext, SIGN_IN } from "@/server/auth";

import { AuthCard } from "../components/auth-card";
import { SignUpForm } from "../components/sign-up-form";
import { TextLink } from "../components/text-link";

export const metadata: Metadata = { title: "Create account" };

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const target = safeNext((await searchParams).next);
  const signInHref =
    target === DEFAULT_NEXT
      ? SIGN_IN
      : `${SIGN_IN}?${new URLSearchParams({ next: target }).toString()}`;

  return (
    <>
      <AuthCard title="Create your account" description="Start with your work email.">
        <SignUpForm />
      </AuthCard>
      <p className="text-[14px] text-muted-foreground">
        Already have an account? <TextLink href={signInHref as Route}>Sign in</TextLink>
      </p>
    </>
  );
}
