import test from "node:test";
import assert from "node:assert/strict";
import {
  TurnstileClientError,
  assertTurnstileSiteKey,
  executeWithTurnstileRetry,
} from "./turnstile-utils.ts";

test("assertTurnstileSiteKey throws UNAVAILABLE when site key is missing in production", () => {
  assert.throws(
    () => assertTurnstileSiteKey("", true),
    (err) => err instanceof TurnstileClientError && err.code === "UNAVAILABLE",
  );
  assert.throws(
    () => assertTurnstileSiteKey("   ", true),
    (err) => err instanceof TurnstileClientError && err.code === "UNAVAILABLE",
  );
});

test("assertTurnstileSiteKey returns null in non-production when site key is missing", () => {
  assert.equal(assertTurnstileSiteKey("", false), null);
});

test("assertTurnstileSiteKey returns trimmed key when present", () => {
  assert.equal(assertTurnstileSiteKey(" 0x4AAAA-site-key ", true), "0x4AAAA-site-key");
});

test("executeWithTurnstileRetry returns valid token on first attempt without retrying", async () => {
  let calls = 0;
  const token = await executeWithTurnstileRetry(async (forceReset) => {
    calls += 1;
    assert.equal(forceReset, false);
    return "valid-turnstile-token";
  });
  assert.equal(token, "valid-turnstile-token");
  assert.equal(calls, 1);
});

test("executeWithTurnstileRetry resets and retries once on TIMEOUT or EXPIRED", async () => {
  let calls = 0;
  const token = await executeWithTurnstileRetry(async (forceReset) => {
    calls += 1;
    if (calls === 1) {
      assert.equal(forceReset, false);
      throw new TurnstileClientError("TIMEOUT", "Security verification timed out.");
    }
    assert.equal(forceReset, true);
    return "fresh-token-after-reset";
  });
  assert.equal(token, "fresh-token-after-reset");
  assert.equal(calls, 2);
});

test("executeWithTurnstileRetry does not retry UNAVAILABLE configuration errors", async () => {
  let calls = 0;
  await assert.rejects(
    () =>
      executeWithTurnstileRetry(async () => {
        calls += 1;
        throw new TurnstileClientError("UNAVAILABLE", "Missing site key");
      }),
    (err) => err instanceof TurnstileClientError && err.code === "UNAVAILABLE",
  );
  assert.equal(calls, 1);
});
