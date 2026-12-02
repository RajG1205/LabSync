import { z } from "zod";

/** Largest raw model payload we will even try to parse (characters). */
export const MAX_AI_CONTENT_CHARS = 8_000;
/** Largest HTTP body we will read from the provider (characters). */
export const MAX_AI_HTTP_BODY_CHARS = 64_000;

export const RecommendationSchema = z.object({
  category: z.string().trim().min(1).max(60),
  why: z.string().trim().min(1).max(400),
  priority: z.enum(["essential", "supporting", "optional"]),
});

export const AiPayloadSchema = z.object({
  summary: z.string().trim().min(1).max(1200),
  recommendations: z.array(RecommendationSchema).min(1).max(6),
  sample_prep: z.array(z.string().trim().min(1).max(300)).max(5).default([]),
});

export type Recommendation = z.infer<typeof RecommendationSchema>;

/** `source` tells the UI whether this came from a language model or the keyword matcher. */
export type RecommendResult = z.infer<typeof AiPayloadSchema> & {
  source: "language-model" | "keyword-fallback";
};

export class AiResponseError extends Error {
  constructor(
    message: string,
    readonly reason: "too_large" | "invalid_json" | "invalid_shape",
  ) {
    super(message);
    this.name = "AiResponseError";
  }
}

/** Safely parse and validate a model's message content. Never trusts its shape. */
export function parseAiContent(content: unknown): Omit<RecommendResult, "source"> {
  if (typeof content !== "string" || content.length === 0) {
    throw new AiResponseError("Empty AI response", "invalid_shape");
  }
  if (content.length > MAX_AI_CONTENT_CHARS) {
    throw new AiResponseError("AI response too large", "too_large");
  }
  let json: unknown;
  try {
    json = JSON.parse(content);
  } catch {
    throw new AiResponseError("AI response was not valid JSON", "invalid_json");
  }
  const parsed = AiPayloadSchema.safeParse(json);
  if (!parsed.success) {
    throw new AiResponseError("AI response did not match the expected shape", "invalid_shape");
  }
  return parsed.data;
}
