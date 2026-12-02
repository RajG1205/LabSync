import { createRateLimiter } from "@/lib/rate-limit";

const intFromEnv = (name: string, fallback: number) => {
  const n = Number.parseInt(process.env[name] ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

// Per client (IP): burst and daily caps. Global: daily provider-call budget
// to bound spend even under a distributed abuse pattern.
const perMinute = createRateLimiter({
  limit: intFromEnv("AI_RATE_LIMIT_PER_MINUTE", 5),
  windowMs: 60_000,
});
const perDay = createRateLimiter({
  limit: intFromEnv("AI_RATE_LIMIT_PER_DAY", 30),
  windowMs: 86_400_000,
});
const globalDaily = createRateLimiter({
  limit: intFromEnv("AI_GLOBAL_DAILY_BUDGET", 500),
  windowMs: 86_400_000,
});

export type AiQuotaResult = { allowed: true } | { allowed: false; message: string };

export function checkAiQuota(clientKey: string): AiQuotaResult {
  const burst = perMinute.check(clientKey);
  if (!burst.allowed) {
    return {
      allowed: false,
      message: `Too many requests. Please wait ${burst.retryAfterSeconds}s and try again.`,
    };
  }
  const day = perDay.check(clientKey);
  if (!day.allowed) {
    return {
      allowed: false,
      message: "Daily AI assistant limit reached. Please try again tomorrow.",
    };
  }
  const global = globalDaily.check("global");
  if (!global.allowed) {
    return {
      allowed: false,
      message: "The AI assistant has reached its daily capacity. Please try again later.",
    };
  }
  return { allowed: true };
}

export function resetAiQuotaForTests() {
  perMinute.reset();
  perDay.reset();
  globalDaily.reset();
}
