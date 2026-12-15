import type { MailMessage } from "./gateway/index.ts";

export type InvitationMail = {
  to: string;
  organizationName: string;
  inviterName: string;
  role: "admin" | "member";
  link: string;
};

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!,
  );

export function buildInvitationMail(input: InvitationMail): MailMessage {
  const role = input.role === "admin" ? "an Admin" : "a Member";
  const subject = `${input.inviterName} invited you to ${input.organizationName} on Orgbase`;
  const text = [
    `${input.inviterName} invited you to join ${input.organizationName} on Orgbase as ${role}.`,
    "",
    `Accept the invitation: ${input.link}`,
    "",
    "The invitation expires in 7 days. If you were not expecting it, ignore this email.",
  ].join("\n");
  const html = `<!doctype html>
<html>
  <body style="font-family: system-ui, sans-serif; color: #111; line-height: 1.5;">
    <h1 style="font-size: 20px;">Orgbase</h1>
    <p><strong>${escapeHtml(input.inviterName)}</strong> invited you to join <strong>${
    escapeHtml(input.organizationName)
  }</strong> as ${role}.</p>
    <p><a href="${
    escapeHtml(input.link)
  }" style="display: inline-block; padding: 10px 16px; background: #111; color: #fff; border-radius: 6px; text-decoration: none;">Accept invitation</a></p>
    <p style="color: #666; font-size: 13px;">The invitation expires in 7 days. If you were not expecting it, ignore this email.</p>
  </body>
</html>`;
  return { to: input.to, subject, html, text };
}
