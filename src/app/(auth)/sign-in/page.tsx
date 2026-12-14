import type { Metadata } from "next";

import { safeNext } from "@/server/auth";

import { AuthCard } from "../components/auth-card";
import { SignInForm } from "../components/sign-in-form";
import { TextLink } from "../components/text-link";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <>
      <AuthCard title="Sign in" description="Welcome back. Enter your details to continue.">
        <SignInForm next={safeNext(next)} />
      </AuthCard>
      <p className="text-[14px] text-muted-foreground">
        No account yet? <TextLink href="/sign-up">Create one</TextLink>
      </p>
    </>
  );
}
