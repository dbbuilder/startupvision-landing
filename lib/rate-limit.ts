// Form rate limit shared across serverless instances (Upstash Redis).
// Fails closed: missing configuration or a Redis timeout counts as over the limit.
//
// Env: UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (the Vercel Marketplace
// names KV_REST_API_URL and KV_REST_API_TOKEN also work).

import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export type RateLimitResult = "ok" | "not_configured" | "limited";

const MAX_SUBMISSIONS = 3;
const WINDOW = "10 m";

let limiter: Ratelimit | null = null;

function getLimiter(): Ratelimit | null {
  const configured =
    (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
    (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
  if (!configured) return null;
  limiter ??= new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(MAX_SUBMISSIONS, WINDOW),
    prefix: "ratelimit:form",
  });
  return limiter;
}

/** Counts one submission against every key (for example the IP and the email address). */
export async function checkRateLimit(form: string, keys: string[]): Promise<RateLimitResult> {
  const rl = getLimiter();
  if (!rl) return "not_configured";
  try {
    const results = await Promise.all(keys.map((key) => rl.limit(`${form}:${key}`)));
    if (results.some((r) => r.reason === "timeout")) console.error("Rate limit: store timed out; treating as limited");
    return results.every((r) => r.success && r.reason !== "timeout") ? "ok" : "limited";
  } catch (error) {
    // Log the error type only: Upstash messages echo the command, which holds the keys (IP, email)
    console.error("Rate limit: store error; treating as limited", error instanceof Error ? error.name : typeof error);
    return "limited";
  }
}
