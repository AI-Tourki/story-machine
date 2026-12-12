import { checkRateLimit } from "@vercel/firewall";

// The limit itself (e.g. 20 requests per 10 minutes per IP) is a Vercel Firewall rule with this ID, set in the dashboard.
export const RATE_LIMIT_ID = "story";

export type RateLimitCheck = typeof checkRateLimit;

type Options = {
  onVercel?: boolean;
  check?: RateLimitCheck;
  log?: (...data: unknown[]) => void;
};

// Returns the response to send instead of a scene, or null to go ahead. Options exist so tests can fake the SDK.
export async function rateLimitResponse(
  request: Request,
  { onVercel = Boolean(process.env.VERCEL), check = checkRateLimit, log = console.error }: Options = {},
): Promise<Response | null> {
  // The SDK reads the client IP from a header only Vercel sets: elsewhere it throws (production) or allows all (dev).
  // shortcut: other hosts get no per-IP limit, only the OpenRouter key's credit cap; add one if we ever leave Vercel.
  if (!onVercel) return null;

  try {
    const { rateLimited, error } = await check(RATE_LIMIT_ID, { request, timeout: 1000 });
    if (error === "not-found") throw new Error(`Vercel Firewall has no rate-limit rule "${RATE_LIMIT_ID}"`);
    if (rateLimited) return Response.json({ error: "Too many scenes. Please wait a minute." }, { status: 429 });
    return null;
  } catch (error) {
    // Fail closed: the SDK would quietly allow everything, and every request costs OpenRouter credits.
    log("Rate-limit check failed", error);
    return Response.json({ error: "The story engine is busy. Please try again." }, { status: 503 });
  }
}
