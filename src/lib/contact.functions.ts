import { createServerFn } from "@tanstack/react-start";
import { ContactInputSchema, type ContactResult } from "@/lib/contact/schema";

export type { ContactResult } from "@/lib/contact/schema";

/**
 * Contact form submission. Validation, spam checks and delivery all happen on
 * the server; the mail-provider key never reaches the browser.
 *
 * Returns { status: "sent" } only after the provider accepted the message, and
 * { status: "unavailable" } when no provider is configured — the UI then offers
 * a direct mailto link instead of pretending anything was sent.
 */
export const submitContact = createServerFn({ method: "POST" })
  .validator((input: unknown) => ContactInputSchema.parse(input))
  .handler(async ({ data }): Promise<ContactResult> => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const { getTrustedClientAddress } = await import("@/lib/request-identity.server");
    const { readContactConfig, deliverContactMessage } =
      await import("@/lib/contact/delivery.server");
    const { contactLimiter } = await import("@/lib/contact/limiter.server");

    // Honeypot filled: this is automated traffic. Refuse without sending.
    if (data.website) throw new Error("Your message could not be sent.");

    const config = readContactConfig();
    if (!config) return { status: "unavailable" };

    const request = getRequest();
    const clientAddress = getTrustedClientAddress(request);
    const limit = contactLimiter.check(clientAddress);
    if (!limit.allowed) {
      throw new Error(`Too many messages. Please wait ${limit.retryAfterSeconds}s and try again.`);
    }

    try {
      await deliverContactMessage(data, config);
    } catch {
      throw new Error("Your message could not be sent. Please try again or email us directly.");
    }
    return { status: "sent" };
  });
