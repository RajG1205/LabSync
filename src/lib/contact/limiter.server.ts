import { createRateLimiter } from "@/lib/rate-limit";

/** 3 messages per 10 minutes per IP (per process; see rate-limit.ts for scope). */
export const contactLimiter = createRateLimiter({ limit: 3, windowMs: 10 * 60_000 });
