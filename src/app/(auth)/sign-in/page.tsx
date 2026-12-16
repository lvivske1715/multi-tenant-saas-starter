import type { Metadata } from "next";
import type { Route } from "next";

import { DEFAULT_NEXT, safeNext } from "@/server/auth";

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
  const target = safeNext(next);
  const signUpHref =
    target === DEFAULT_NEXT
      ? "/sign-up"
      : `/sign-up?${new URLSearchParams({ next: target }).toString()}`;

  return (
    <>
      <AuthCard title="Sign in" description="Welcome back. Enter your details to continue.">
        <SignInForm next={target} />
      </AuthCard>
      <p className="text-[14px] text-muted-foreground">
        No account yet? <TextLink href={signUpHref as Route}>Create one</TextLink>
      </p>
    </>
  );
}
