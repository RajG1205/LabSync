import {
  AiResponseError,
  MAX_AI_HTTP_BODY_CHARS,
  parseAiContent,
  type RecommendResult,
} from "./schema";

export type ProviderOptions = {
  apiKey: string;
  model: string;
  system: string;
  goal: string;
  timeoutMs: number;
  maxOutputTokens: number;
  endpoint?: string;
  fetchImpl?: typeof fetch;
};

/**
 * Calls the language model with a hard timeout, bounded response size and
 * strict validation. Provider details are logged server-side only; callers
 * receive controlled, user-safe error messages.
 */
export async function callLanguageModel(opts: ProviderOptions): Promise<RecommendResult> {
  const doFetch = opts.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs);

  let res: Response;
  try {
    res = await doFetch(opts.endpoint ?? "https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${opts.apiKey}` },
      body: JSON.stringify({
        model: opts.model,
        response_format: { type: "json_object" },
        max_tokens: opts.maxOutputTokens,
        temperature: 0.2,
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.goal },
        ],
      }),
    });
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error("The AI assistant took too long to respond. Please try again.");
    }
    console.error("[ai] network error", err instanceof Error ? err.message : err);
    throw new Error("Could not reach the AI assistant. Please try again.");
  }

  try {
    if (res.status === 429)
      throw new Error("The AI assistant is busy right now. Please retry in a moment.");
    if (!res.ok) {
      console.error("[ai] provider error status", res.status);
      throw new Error("The AI assistant could not answer that request.");
    }

    const text = await res.text();
    if (text.length > MAX_AI_HTTP_BODY_CHARS) {
      console.error("[ai] provider body too large", text.length);
      throw new Error("The AI assistant returned an unusable response. Please try again.");
    }

    let envelope: { choices?: { message?: { content?: unknown } }[] };
    try {
      envelope = JSON.parse(text);
    } catch {
      console.error("[ai] provider returned non-JSON envelope");
      throw new Error("The AI assistant returned an unusable response. Please try again.");
    }

    try {
      const parsed = parseAiContent(envelope.choices?.[0]?.message?.content);
      return { ...parsed, source: "language-model" };
    } catch (err) {
      if (err instanceof AiResponseError) {
        console.error("[ai] rejected model output:", err.reason);
        throw new Error("The AI assistant returned an unusable response. Please try again.");
      }
      throw err;
    }
  } finally {
    clearTimeout(timer);
  }
}
