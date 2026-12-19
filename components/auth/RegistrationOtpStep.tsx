"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import {
  applyOtpBackspace,
  applyOtpInput,
  applyOtpPaste,
  createEmptyOtpDigits,
} from "./otp-utils";

function maskEmail(email: string): string {
  const trimmed = email.trim();
  const at = trimmed.indexOf("@");
  if (at <= 0) return trimmed;
  const local = trimmed.slice(0, at);
  const domain = trimmed.slice(at + 1);
  if (local.length <= 2) {
    return `${local[0]}***@${domain}`;
  }
  return `${local[0]}${"*".repeat(Math.min(4, local.length - 2))}${local[local.length - 1]}@${domain}`;
}

function formatMMSS(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

interface RegistrationOtpStepProps {
  email: string;
  busy: boolean;
  expiresInSeconds?: number;
  resendCooldownSeconds?: number;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<{ expiresInSeconds?: number; resendCooldownSeconds?: number } | void>;
  onBack: () => void;
}

export function RegistrationOtpStep({
  email,
  busy,
  expiresInSeconds = 300,
  resendCooldownSeconds = 60,
  onVerify,
  onResend,
  onBack,
}: RegistrationOtpStepProps) {
  const [digits, setDigits] = useState<string[]>(createEmptyOtpDigits);
  const [expiresLeft, setExpiresLeft] = useState(expiresInSeconds);
  const [cooldownLeft, setCooldownLeft] = useState(resendCooldownSeconds);
  const [resending, setResending] = useState(false);
  const [localErr, setLocalErr] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    inputsRef.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (expiresLeft <= 0) return;
    const t = setTimeout(() => setExpiresLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [expiresLeft]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const t = setTimeout(() => setCooldownLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldownLeft]);

  const code = digits.join("");
  const isComplete = /^\d{6}$/.test(code);
  const isExpired = expiresLeft <= 0;

  function handleDigitChange(idx: number, raw: string) {
    setLocalErr(null);
    const res = applyOtpInput(digits, idx, raw);
    setDigits(res.digits);
    if (res.nextFocusIdx !== idx || res.digits[idx] !== "") {
      inputsRef.current[res.nextFocusIdx]?.focus();
    }
  }

  function handleKeyDown(idx: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace") {
      e.preventDefault();
      setLocalErr(null);
      const res = applyOtpBackspace(digits, idx);
      setDigits(res.digits);
      if (res.nextFocusIdx !== idx) {
        inputsRef.current[res.nextFocusIdx]?.focus();
      }
    } else if (e.key === "ArrowLeft" && idx > 0) {
      e.preventDefault();
      inputsRef.current[idx - 1]?.focus();
    } else if (e.key === "ArrowRight" && idx < 5) {
      e.preventDefault();
      inputsRef.current[idx + 1]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      inputsRef.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      inputsRef.current[5]?.focus();
    }
  }

  function handlePaste(idx: number, e: React.ClipboardEvent<HTMLInputElement>) {
    const res = applyOtpPaste(digits, idx, e.clipboardData.getData("text"));
    if (!res) return;
    e.preventDefault();
    setLocalErr(null);
    setDigits(res.digits);
    inputsRef.current[res.nextFocusIdx]?.focus();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || resending) return;
    if (isExpired) {
      setLocalErr("This verification code has expired. Please request a new code.");
      return;
    }
    if (!isComplete) {
      setLocalErr("Please enter all 6 digits from your verification email.");
      return;
    }
    setLocalErr(null);
    setInfoMsg(null);
    await onVerify(code);
  }

  async function handleResendClick() {
    if (cooldownLeft > 0 || resending || busy) return;
    setResending(true);
    setLocalErr(null);
    setInfoMsg(null);
    try {
      const res = await onResend();
      setDigits(["", "", "", "", "", ""]);
      setExpiresLeft(res?.expiresInSeconds ?? 300);
      setCooldownLeft(res?.resendCooldownSeconds ?? 60);
      setInfoMsg("A new 6-digit verification code has been sent.");
      inputsRef.current[0]?.focus();
    } catch {
      // Parent error banner displays API/Turnstile failures
    } finally {
      setResending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div
        style={{
          padding: "14px 16px",
          borderRadius: 14,
          background: "var(--Bs)",
          border: "1px solid rgba(26,115,232,.25)",
          display: "flex",
          gap: 12,
          alignItems: "flex-start",
        }}
      >
        <Icon n="mail" s={18} style={{ color: "var(--Bt)", marginTop: 2, flex: "none" }} />
        <div style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 13.5 }}>
          <b style={{ color: "var(--fg)", fontSize: 14.5 }}>Verify your email address</b>
          <span style={{ color: "var(--fg2)", lineHeight: 1.45 }}>
            We sent a 6-digit verification code to{" "}
            <strong style={{ color: "var(--fg)" }}>{maskEmail(email)}</strong>.
          </span>
        </div>
      </div>

      {infoMsg ? (
        <div
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            background: "var(--Gs)",
            color: "var(--Gt)",
            fontSize: 13,
          }}
        >
          {infoMsg}
        </div>
      ) : null}

      {localErr ? (
        <div
          role="alert"
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            background: "var(--Rs)",
            color: "var(--Rt)",
            fontSize: 13,
          }}
        >
          {localErr}
        </div>
      ) : null}

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12.5 }}>
          <span style={{ fontWeight: 600, color: "var(--fg2)" }}>6-digit verification code</span>
          <span
            style={{
              fontFamily: "var(--fm)",
              fontWeight: 700,
              color: isExpired ? "var(--Rt)" : "var(--fg3)",
            }}
          >
            {isExpired ? "Code expired" : `Expires in ${formatMMSS(expiresLeft)}`}
          </span>
        </div>

        <div
          role="group"
          aria-label="6-digit verification code"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
            gap: "clamp(6px, 2vw, 10px)",
            width: "100%",
            boxSizing: "border-box",
          }}
        >
          {digits.map((digit, idx) => {
            const isFocused = focusedIdx === idx;
            const isHovered = hoveredIdx === idx && !busy && !resending;
            const hasError = Boolean(localErr) || isExpired;
            const borderColor = hasError
              ? "var(--R)"
              : isFocused || digit
                ? "var(--B)"
                : isHovered
                  ? "rgba(66,133,244,.55)"
                  : "var(--ln2)";
            const boxShadow = isFocused
              ? hasError
                ? "0 0 0 3px rgba(234,67,53,.22)"
                : "0 0 0 3px var(--Bs)"
              : "none";

            return (
              <input
                key={idx}
                ref={(el) => {
                  inputsRef.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                autoComplete={idx === 0 ? "one-time-code" : "off"}
                maxLength={6}
                aria-label={`Verification digit ${idx + 1}`}
                aria-invalid={hasError}
                value={digit}
                disabled={busy || resending}
                onFocus={(e) => {
                  setFocusedIdx(idx);
                  e.currentTarget.select();
                }}
                onBlur={() => setFocusedIdx((cur) => (cur === idx ? null : cur))}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx((cur) => (cur === idx ? null : cur))}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={(e) => handlePaste(idx, e)}
                style={{
                  width: "100%",
                  minWidth: 0,
                  boxSizing: "border-box",
                  height: "clamp(46px, 12vw, 54px)",
                  padding: 0,
                  margin: 0,
                  textAlign: "center",
                  lineHeight: 1,
                  fontVariantNumeric: "tabular-nums",
                  borderRadius: 12,
                  border: `1.5px solid ${borderColor}`,
                  boxShadow,
                  background: hasError ? "var(--Rs)" : isFocused ? "var(--s1, var(--bg))" : "var(--bg)",
                  color: "var(--fg)",
                  fontFamily: "var(--fm)",
                  fontWeight: 700,
                  fontSize: "clamp(18px, 4.5vw, 22px)",
                  caretColor: "var(--B)",
                  outline: "none",
                  appearance: "none",
                  transition: "border-color .15s ease, box-shadow .15s ease, background-color .15s ease",
                }}
              />
            );
          })}
        </div>
      </div>

      <button
        type="submit"
        disabled={busy || resending || !isComplete || isExpired}
        style={{
          height: 50,
          border: 0,
          borderRadius: 12,
          background: "var(--btn)",
          color: "#fff",
          font: "700 15.5px var(--fu)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          cursor: busy || resending || !isComplete || isExpired ? "not-allowed" : "pointer",
          opacity: busy || resending || !isComplete || isExpired ? 0.6 : 1,
        }}
      >
        {busy ? "Verifying & creating account…" : "Verify & Create Account"}
      </button>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          flexWrap: "wrap",
          fontSize: 13.5,
        }}
      >
        <button
          type="button"
          disabled={busy || resending}
          onClick={onBack}
          style={{
            border: 0,
            background: "transparent",
            color: "var(--fg2)",
            font: "600 13.5px var(--fu)",
            cursor: busy || resending ? "not-allowed" : "pointer",
            padding: "4px 0",
          }}
        >
          ← Back to edit details
        </button>

        <button
          type="button"
          disabled={cooldownLeft > 0 || resending || busy}
          onClick={handleResendClick}
          style={{
            border: 0,
            background: "transparent",
            color: cooldownLeft > 0 ? "var(--fg3)" : "var(--Bt)",
            font: "700 13.5px var(--fu)",
            cursor: cooldownLeft > 0 || resending || busy ? "not-allowed" : "pointer",
            padding: "4px 0",
          }}
        >
          {resending
            ? "Sending…"
            : cooldownLeft > 0
              ? `Resend code in ${cooldownLeft}s`
              : "Resend code"}
        </button>
      </div>
    </form>
  );
}
