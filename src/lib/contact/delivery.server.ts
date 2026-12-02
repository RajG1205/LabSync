import type { ContactInput } from "./schema";

export type ContactDeliveryConfig = {
  apiKey: string;
  to: string;
  from: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
};

export function readContactConfig(
  env: NodeJS.ProcessEnv = process.env,
): ContactDeliveryConfig | null {
  const apiKey = env["CONTACT_RESEND_API_KEY"];
  const to = env["CONTACT_TO_EMAIL"];
  const from = env["CONTACT_FROM_EMAIL"];
  if (!apiKey || !to || !from) return null;
  return { apiKey, to, from };
}

const oneLine = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

/**
 * Sends the inquiry through Resend's HTTP API. Resolves only when the
 * provider accepted the message (2xx); any other outcome throws, so the
 * caller can never report success for a message that was not handed off.
 */
export async function deliverContactMessage(
  input: ContactInput,
  config: ContactDeliveryConfig,
): Promise<void> {
  const doFetch = config.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs ?? 10_000);
  try {
    const res = await doFetch("https://api.resend.com/emails", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        from: config.from,
        to: [config.to],
        reply_to: input.email,
        subject: `[LabSync contact: ${input.topic}] ${oneLine(input.name)}`.slice(0, 200),
        text: `From: ${oneLine(input.name)} <${input.email}>\nTopic: ${input.topic}\n\n${input.message}`,
      }),
    });
    if (!res.ok) {
      console.error("[contact] provider rejected message, status", res.status);
      throw new Error("Mail provider rejected the message");
    }
  } finally {
    clearTimeout(timer);
  }
}
