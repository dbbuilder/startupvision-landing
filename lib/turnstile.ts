// Server-side Cloudflare Turnstile verification. Fails closed: missing configuration,
// a network error or any unexpected answer counts as a failed check.
//
// Env: TURNSTILE_SECRET_KEY (widget secret) and TURNSTILE_HOSTNAMES (comma-separated
// frontend hostnames this deployment accepts; never localhost in production).

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export type TurnstileResult = "ok" | "not_configured" | "failed";

export async function verifyTurnstile(
  token: unknown,
  expectedAction: string,
  remoteip?: string
): Promise<TurnstileResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  const hostnames = new Set(
    (process.env.TURNSTILE_HOSTNAMES ?? "")
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean)
  );
  if (!secret || hostnames.size === 0) return "not_configured";

  if (typeof token !== "string" || token.length === 0 || token.length > 2048) {
    return "failed";
  }

  try {
    const response = await fetch(SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: new URLSearchParams({
        secret,
        response: token,
        ...(remoteip ? { remoteip } : {}),
      }),
    });
    if (!response.ok) return "failed";
    const result = await response.json();
    return result.success === true &&
      result.action === expectedAction &&
      hostnames.has(result.hostname)
      ? "ok"
      : "failed";
  } catch {
    return "failed";
  }
}
