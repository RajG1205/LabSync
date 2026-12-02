import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiResponseError, MAX_AI_CONTENT_CHARS, parseAiContent } from "./schema";
import { keywordRecommend } from "./keyword-fallback";
import { callLanguageModel } from "./provider.server";
import { checkAiQuota, resetAiQuotaForTests } from "./quota.server";

const valid = {
  summary: "Use SEM for morphology.",
  recommendations: [{ category: "SEM", why: "High-resolution imaging.", priority: "essential" }],
  sample_prep: ["Sputter-coat the sample."],
};

describe("AI response validation", () => {
  it("accepts a well-formed payload", () => {
    expect(parseAiContent(JSON.stringify(valid)).recommendations[0]?.category).toBe("SEM");
  });

  it.each([
    ["not json", "this is not json", "invalid_json"],
    ["empty string", "", "invalid_shape"],
    ["wrong shape", JSON.stringify({ hello: "world" }), "invalid_shape"],
    [
      "bad priority",
      JSON.stringify({
        ...valid,
        recommendations: [{ category: "SEM", why: "x", priority: "urgent" }],
      }),
      "invalid_shape",
    ],
    ["no recommendations", JSON.stringify({ ...valid, recommendations: [] }), "invalid_shape"],
    [
      "too many recommendations",
      JSON.stringify({ ...valid, recommendations: Array(7).fill(valid.recommendations[0]) }),
      "invalid_shape",
    ],
    ["oversized", "x".repeat(MAX_AI_CONTENT_CHARS + 1), "too_large"],
  ])("rejects malformed output: %s", (_n, content, reason) => {
    expect(() => parseAiContent(content)).toThrow(AiResponseError);
    try {
      parseAiContent(content);
    } catch (e) {
      expect((e as AiResponseError).reason).toBe(reason);
    }
  });

  it("rejects non-string content", () => {
    expect(() => parseAiContent({ not: "a string" })).toThrow(AiResponseError);
    expect(() => parseAiContent(undefined)).toThrow(AiResponseError);
  });
});

describe("keyword fallback is honestly labelled", () => {
  it("marks results as keyword-fallback and says it is not AI analysis", () => {
    const r = keywordRecommend("surface morphology of a coating");
    expect(r.source).toBe("keyword-fallback");
    expect(r.summary.toLowerCase()).toContain("not an ai analysis");
    expect(r.recommendations[0]?.category).toBe("SEM");
  });
});

function okResponse(content: unknown) {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
}
const opts = {
  apiKey: "test-key",
  model: "m",
  system: "s",
  goal: "characterise a coating",
  timeoutMs: 50,
  maxOutputTokens: 100,
};

describe("language model provider call", () => {
  it("returns validated output labelled as language-model", async () => {
    const r = await callLanguageModel({
      ...opts,
      fetchImpl: async () => okResponse(JSON.stringify(valid)),
    });
    expect(r.source).toBe("language-model");
  });

  it("rejects malformed model output with a controlled message", async () => {
    await expect(
      callLanguageModel({ ...opts, fetchImpl: async () => okResponse("{broken") }),
    ).rejects.toThrow(/unusable response/);
  });

  it("does not leak provider error bodies", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(
      callLanguageModel({
        ...opts,
        fetchImpl: async () => new Response("secret-internal-detail sk-123", { status: 500 }),
      }),
    ).rejects.toThrow("The AI assistant could not answer that request.");
    spy.mockRestore();
  });

  it("maps 429 to a retry message", async () => {
    await expect(
      callLanguageModel({ ...opts, fetchImpl: async () => new Response("", { status: 429 }) }),
    ).rejects.toThrow(/busy/);
  });

  it("times out hung requests", async () => {
    const hang: typeof fetch = (_u, init) =>
      new Promise((_res, rej) => {
        init?.signal?.addEventListener("abort", () => {
          const e = new Error("aborted");
          e.name = "AbortError";
          rej(e);
        });
      });
    await expect(callLanguageModel({ ...opts, fetchImpl: hang })).rejects.toThrow(/too long/);
  });

  it("rejects oversized provider bodies", async () => {
    await expect(
      callLanguageModel({
        ...opts,
        fetchImpl: async () => new Response("x".repeat(70_000), { status: 200 }),
      }),
    ).rejects.toThrow(/unusable response/);
  });
});

describe("AI request quotas", () => {
  beforeEach(() => resetAiQuotaForTests());

  it("enforces the per-minute limit per client", () => {
    for (let i = 0; i < 5; i++) expect(checkAiQuota("1.2.3.4").allowed).toBe(true);
    const blocked = checkAiQuota("1.2.3.4");
    expect(blocked.allowed).toBe(false);
    expect(checkAiQuota("5.6.7.8").allowed).toBe(true);
  });
});
