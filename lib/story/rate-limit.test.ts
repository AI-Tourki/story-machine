import { test } from "node:test";
import assert from "node:assert/strict";
import { RATE_LIMIT_ID, rateLimitResponse, type RateLimitCheck } from "./rate-limit.ts";

const request = new Request("https://story.example/api/story", { method: "POST" });
const answer = (result: Awaited<ReturnType<RateLimitCheck>>): RateLimitCheck => async () => result;
const quiet = () => {}; // the function logs failures; keep test output clean

test("should let the request through when the visitor is under the limit", async () => {
  assert.equal(await rateLimitResponse(request, { onVercel: true, check: answer({ rateLimited: false }) }), null);
});

test("should answer 429 when the visitor is over the limit", async () => {
  const response = await rateLimitResponse(request, { onVercel: true, check: answer({ rateLimited: true }) });
  assert.equal(response?.status, 429);
});

test("should fail closed with 503 when the dashboard rule is missing", async () => {
  const response = await rateLimitResponse(request, {
    onVercel: true,
    check: answer({ rateLimited: false, error: "not-found" }),
    log: quiet,
  });
  assert.equal(response?.status, 503);
});

test("should fail closed with 503 when the check throws or times out", async () => {
  const check: RateLimitCheck = async () => {
    throw new Error("TimeoutError");
  };
  const response = await rateLimitResponse(request, { onVercel: true, check, log: quiet });
  assert.equal(response?.status, 503);
});

test("should skip the check off Vercel, where no trusted client IP exists", async () => {
  let called = false;
  const check: RateLimitCheck = async () => {
    called = true;
    return { rateLimited: true };
  };
  assert.equal(await rateLimitResponse(request, { onVercel: false, check }), null);
  assert.equal(called, false);
});

test("should check the rule named story", async () => {
  let checkedId = "";
  const check: RateLimitCheck = async (id) => {
    checkedId = id;
    return { rateLimited: false };
  };
  await rateLimitResponse(request, { onVercel: true, check });
  assert.equal(checkedId, RATE_LIMIT_ID);
});
