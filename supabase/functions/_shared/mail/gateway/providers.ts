import type { MailGateway, MailMessage } from "./index.ts";

export function createMailpitGateway(baseUrl: string, from: string): MailGateway {
  return {
    async send(message) {
      const response = await fetch(`${baseUrl}/api/v1/send`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          From: { Email: from, Name: "Orgbase" },
          To: [{ Email: message.to }],
          Subject: message.subject,
          HTML: message.html,
          Text: message.text,
        }),
      });
      if (!response.ok) throw new Error(`Mailpit responded with ${response.status}`);
    },
  };
}

export function createResendGateway(apiKey: string, from: string): MailGateway {
  return {
    async send(message) {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from,
          to: [message.to],
          subject: message.subject,
          html: message.html,
          text: message.text,
        }),
      });
      if (!response.ok) throw new Error(`Resend responded with ${response.status}`);
    },
  };
}

export type MemoryMailGateway = MailGateway & { sent: MailMessage[] };

export function createMemoryMailGateway(): MemoryMailGateway {
  const gateway: MemoryMailGateway = {
    sent: [],
    send(message) {
      gateway.sent.push(message);
      return Promise.resolve();
    },
  };
  return gateway;
}
