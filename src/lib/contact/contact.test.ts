import { describe, expect, it, vi } from "vitest";
import { ContactInputSchema } from "./schema";
import { deliverContactMessage, readContactConfig } from "./delivery.server";

const good = {
  name: "Dr. Meera Iyer",
  email: "meera@uni.edu",
  topic: "onboarding" as const,
  message: "We would like to list our XRD facility.",
  website: "",
};
const config = { apiKey: "k", to: "to@x.test", from: "from@x.test" };

describe("contact form", () => {
  it("validates input", () => {
    expect(ContactInputSchema.safeParse(good).success).toBe(true);
    expect(ContactInputSchema.safeParse({ ...good, email: "nope" }).success).toBe(false);
    expect(ContactInputSchema.safeParse({ ...good, message: "short" }).success).toBe(false);
    expect(ContactInputSchema.safeParse({ ...good, topic: "other" }).success).toBe(false);
    expect(ContactInputSchema.safeParse({ ...good, website: "http://spam" }).success).toBe(false);
  });

  it("reports unconfigured when any mail env var is missing", () => {
    expect(readContactConfig({})).toBeNull();
    expect(
      readContactConfig({ CONTACT_RESEND_API_KEY: "k", CONTACT_TO_EMAIL: "a@b.c" }),
    ).toBeNull();
    expect(
      readContactConfig({
        CONTACT_RESEND_API_KEY: "k",
        CONTACT_TO_EMAIL: "a@b.c",
        CONTACT_FROM_EMAIL: "d@e.f",
      }),
    ).not.toBeNull();
  });

  it("resolves only after the provider accepts the message", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    await expect(
      deliverContactMessage(ContactInputSchema.parse(good), { ...config, fetchImpl }),
    ).resolves.toBeUndefined();
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("throws (never reports success) when the provider rejects or fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      deliverContactMessage(ContactInputSchema.parse(good), {
        ...config,
        fetchImpl: async () => new Response("no", { status: 500 }),
      }),
    ).rejects.toThrow();
    await expect(
      deliverContactMessage(ContactInputSchema.parse(good), {
        ...config,
        fetchImpl: async () => {
          throw new Error("network down");
        },
      }),
    ).rejects.toThrow();
  });

  it("strips newlines from header-bound fields", async () => {
    let body = "";
    await deliverContactMessage(
      ContactInputSchema.parse({ ...good, name: "Eve\r\nBcc: evil@x.test" }),
      {
        ...config,
        fetchImpl: async (_u, init) => {
          body = String(init?.body);
          return new Response("{}", { status: 200 });
        },
      },
    );
    const subject = (JSON.parse(body) as { subject: string }).subject;
    expect(subject).not.toMatch(/[\r\n]/);
  });
});
