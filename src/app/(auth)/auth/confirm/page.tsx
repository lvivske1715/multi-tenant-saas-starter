import type { Metadata } from "next";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { emailLinkKind, parseEmailLink } from "@/server/auth";

import { confirmEmailAction } from "../../actions";
import { AuthCard } from "../../components/auth-card";
import { TextLink } from "../../components/text-link";
import { errorMessages } from "../../form-state";

export const metadata: Metadata = { title: "Continue" };

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token_hash?: string; type?: string; email?: string; error?: string }>;
}) {
  const params = await searchParams;
  const link = params.error ? null : parseEmailLink(params);

  return (
    <AuthCard
      title={link ? emailLinkKind(link.type).title : "Link not valid"}
      description={
        link ? (
          <>
            Continue as <span className="font-medium text-foreground">{link.email}</span>.
          </>
        ) : undefined
      }
    >
      {link ? (
        <form action={confirmEmailAction} className="flex flex-col gap-4">
          <input type="hidden" name="token_hash" value={link.tokenHash} />
          <input type="hidden" name="type" value={link.type} />
          <input type="hidden" name="email" value={link.email} />
          <Button type="submit">Continue</Button>
        </form>
      ) : (
        <>
          <Alert>
            {errorMessages[params.error === "rate_limited" ? "rate_limited" : "invalid_link"]}
          </Alert>
          <TextLink href="/sign-in">Back to sign in</TextLink>
        </>
      )}
    </AuthCard>
  );
}
