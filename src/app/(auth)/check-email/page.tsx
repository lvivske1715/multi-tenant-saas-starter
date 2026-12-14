import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { emailLinkKind, emailLinkType, emailSchema, SIGN_IN } from "@/server/auth";

import { AuthCard } from "../components/auth-card";
import { ResendForm } from "../components/resend-form";
import { TextLink } from "../components/text-link";

export const metadata: Metadata = { title: "Check your email" };

export default async function CheckEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; type?: string }>;
}) {
  const params = await searchParams;
  const email = emailSchema.safeParse(params.email);
  const type = emailLinkType(params.type);
  if (!email.success || !type) redirect(SIGN_IN);

  return (
    <AuthCard
      title="Check your email"
      description={
        <>
          We sent a link to <span className="font-medium text-foreground">{email.data}</span>. It
          expires in 1 hour.
        </>
      }
    >
      <ResendForm email={email.data} type={type} />
      <p className="text-center text-[14px] text-muted-foreground">
        <TextLink href={emailLinkKind(type).retry}>Use a different email</TextLink>
      </p>
    </AuthCard>
  );
}
