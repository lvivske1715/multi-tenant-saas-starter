import { requireEnv } from "../../env.ts";
import { createMailpitGateway, createResendGateway } from "./providers.ts";

export function createMailGateway(): MailGateway {
  const from = requireEnv("MAIL_FROM");
  const resendKey = Deno.env.get("RESEND_API_KEY");
  if (resendKey) return createResendGateway(resendKey, from);
  return createMailpitGateway(requireEnv("MAILPIT_URL"), from);
}

export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type MailGateway = {
  send(message: MailMessage): Promise<void>;
};
