import test from "node:test";
import assert from "node:assert/strict";
import {
  applyOtpBackspace,
  applyOtpInput,
  applyOtpPaste,
  createEmptyOtpDigits,
} from "./otp-utils.ts";

test("typing 6 digits preserves leading zeros and advances focus", () => {
  let digits = createEmptyOtpDigits();
  const code = "007420";
  for (let i = 0; i < code.length; i++) {
    const res = applyOtpInput(digits, i, code[i]);
    digits = res.digits;
    assert.equal(res.nextFocusIdx, Math.min(5, i + 1));
  }
  assert.equal(digits.join(""), "007420");
});

test("typing into an already-filled box replaces only that box", () => {
  const initial = ["1", "2", "3", "4", "5", "6"];
  const res = applyOtpInput(initial, 2, "39");
  assert.deepEqual(res.digits, ["1", "2", "9", "4", "5", "6"]);
  assert.equal(res.nextFocusIdx, 3);

  const resStart = applyOtpInput(initial, 2, "83");
  assert.deepEqual(resStart.digits, ["1", "2", "8", "4", "5", "6"]);
  assert.equal(resStart.nextFocusIdx, 3);
});

test("invalid characters are stripped and never inserted", () => {
  const initial = ["1", "", "", "", "", ""];
  const res = applyOtpInput(initial, 1, "a!@#");
  assert.deepEqual(res.digits, ["1", "", "", "", "", ""]);
  assert.equal(res.nextFocusIdx, 1);
});

test("pasting a complete 6-digit OTP into any box fills all 6 boxes and preserves leading zeros", () => {
  const initial = ["9", "9", "", "", "", ""];
  const res = applyOtpPaste(initial, 3, " 007420\n");
  assert.ok(res);
  assert.deepEqual(res.digits, ["0", "0", "7", "4", "2", "0"]);
  assert.equal(res.nextFocusIdx, 5);
});

test("pasting non-numeric text is ignored without altering existing digits", () => {
  const initial = ["1", "2", "", "", "", ""];
  const res = applyOtpPaste(initial, 2, "abcdef");
  assert.equal(res, null);
});

test("backspace clears current filled digit or moves back on empty box", () => {
  const d1 = applyOtpBackspace(["1", "2", "3", "", "", ""], 2);
  assert.deepEqual(d1.digits, ["1", "2", "", "", "", ""]);
  assert.equal(d1.nextFocusIdx, 2);

  const d2 = applyOtpBackspace(d1.digits, 2);
  assert.deepEqual(d2.digits, ["1", "", "", "", "", ""]);
  assert.equal(d2.nextFocusIdx, 1);

  const d0 = applyOtpBackspace(createEmptyOtpDigits(), 0);
  assert.deepEqual(d0.digits, createEmptyOtpDigits());
  assert.equal(d0.nextFocusIdx, 0);
});
