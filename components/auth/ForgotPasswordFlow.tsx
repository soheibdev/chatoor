"use client";

import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import { forgotPassword, handleApiError, resetPassword, verifyResetOtp } from "@/lib/api";

interface ForgotPasswordFlowProps {
  initialEmail?: string;
  executeTurnstile?: (action: string) => Promise<string | undefined>;
  onBack: (successMessage?: string) => void;
}

export function ForgotPasswordFlow({ initialEmail = "", executeTurnstile, onBack }: ForgotPasswordFlowProps) {
  const [step, setStep] = useState<"email" | "otp" | "password">("email");
  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [info, setInfo] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const inputStyle: React.CSSProperties = {
    height: 46,
    padding: "0 14px",
    borderRadius: 12,
    border: "1px solid var(--ln2)",
    background: "var(--bg)",
    color: "var(--fg)",
    fontSize: 15,
    width: "100%",
    boxSizing: "border-box",
  };

  async function handleSendOtp(e?: React.FormEvent) {
    e?.preventDefault();
    const normalized = email.trim().toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      setErr("Please enter a valid email address.");
      return;
    }
    setBusy(true);
    setErr(null);
    setInfo(null);
    try {
      const turnstileToken = await executeTurnstile?.("forgot_password");
      const res = await forgotPassword(normalized, turnstileToken);
      setEmail(normalized);
      setInfo(res.message || "If an account with that email exists, a verification code has been sent.");
      setStep("otp");
      setCooldown(60);
    } catch (error) {
      const mapped = handleApiError(error);
      const serverMsg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErr(serverMsg || mapped.m);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    const cleanedOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanedOtp)) {
      setErr("Enter the 6-digit verification code sent to your email.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const turnstileToken = await executeTurnstile?.("verify_otp");
      await verifyResetOtp(email, cleanedOtp, turnstileToken);
      setOtp(cleanedOtp);
      setInfo("Code verified. Choose a new password below.");
      setStep("password");
    } catch (error) {
      const serverMsg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErr(serverMsg || handleApiError(error).m);
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      setErr("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErr("Passwords do not match.");
      return;
    }
    setBusy(true);
    setErr(null);
    try {
      const turnstileToken = await executeTurnstile?.("reset_password");
      const res = await resetPassword(email, otp, newPassword, turnstileToken);
      onBack(res.message || "Password reset successfully. You can now log in.");
    } catch (error) {
      const serverMsg = (error as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErr(serverMsg || handleApiError(error).m);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ font: "700 17px var(--fu)", color: "var(--fg)" }}>Reset your password</div>
          <div style={{ fontSize: 13, color: "var(--fg2)", marginTop: 2 }}>
            {step === "email" && "Enter your email to receive a 6-digit verification code."}
            {step === "otp" && `Enter the 6-digit code sent to ${email} (expires in 5 minutes).`}
            {step === "password" && "Create a new strong password for your account."}
          </div>
        </div>
      </div>

      {err && (
        <div
          role="alert"
          style={{
            padding: "10px 12px",
            borderRadius: 12,
            background: "var(--Rs)",
            border: "1px solid var(--R)",
            color: "var(--Rt)",
            fontSize: 13.5,
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <Icon n="circle-alert" s={16} />
          <span>{err}</span>
        </div>
      )}

      {info && !err && (
        <div
          style={{
            padding: "10px 12px",
            borderRadius: 12,
            background: "var(--Bs)",
            border: "1px solid var(--B)",
            color: "var(--fg)",
            fontSize: 13.5,
          }}
        >
          {info}
        </div>
      )}

      {step === "email" && (
        <form onSubmit={handleSendOtp} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600 }}>
            Email address
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              disabled={busy}
              style={inputStyle}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="ym-press"
            style={{
              height: 48,
              border: 0,
              borderRadius: 12,
              background: "var(--btn)",
              boxShadow: "0 3px 0 var(--btnd)",
              color: "#fff",
              font: "700 15px var(--fu)",
              cursor: "pointer",
              opacity: busy ? 0.8 : 1,
            }}
          >
            {busy ? "Sending code…" : "Send verification code"}
          </button>
        </form>
      )}

      {step === "otp" && (
        <form onSubmit={handleVerifyOtp} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600 }}>
            6-digit verification code
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="123456"
              disabled={busy}
              style={{
                ...inputStyle,
                letterSpacing: 6,
                fontWeight: 700,
                textAlign: "center",
                fontSize: 18,
              }}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="ym-press"
            style={{
              height: 48,
              border: 0,
              borderRadius: 12,
              background: "var(--btn)",
              boxShadow: "0 3px 0 var(--btnd)",
              color: "#fff",
              font: "700 15px var(--fu)",
              cursor: "pointer",
              opacity: busy ? 0.8 : 1,
            }}
          >
            {busy ? "Verifying…" : "Verify code"}
          </button>
          <button
            type="button"
            disabled={busy || cooldown > 0}
            onClick={() => void handleSendOtp()}
            style={{
              height: 40,
              borderRadius: 10,
              border: "1px solid var(--ln2)",
              background: "transparent",
              color: "var(--fg2)",
              font: "600 13px var(--fu)",
              cursor: cooldown > 0 ? "not-allowed" : "pointer",
              opacity: cooldown > 0 ? 0.6 : 1,
            }}
          >
            {cooldown > 0 ? `Resend code in ${cooldown}s` : "Resend verification code"}
          </button>
        </form>
      )}

      {step === "password" && (
        <form onSubmit={handleResetPassword} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600 }}>
            New password
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              autoComplete="new-password"
              disabled={busy}
              style={inputStyle}
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 13, fontWeight: 600 }}>
            Confirm new password
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your new password"
              autoComplete="new-password"
              disabled={busy}
              style={inputStyle}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="ym-press"
            style={{
              height: 48,
              border: 0,
              borderRadius: 12,
              background: "var(--btn)",
              boxShadow: "0 3px 0 var(--btnd)",
              color: "#fff",
              font: "700 15px var(--fu)",
              cursor: "pointer",
              opacity: busy ? 0.8 : 1,
            }}
          >
            {busy ? "Resetting password…" : "Update password"}
          </button>
        </form>
      )}

      <button
        type="button"
        disabled={busy}
        onClick={() => onBack()}
        style={{
          height: 40,
          border: 0,
          background: "transparent",
          color: "var(--fg2)",
          font: "600 13.5px var(--fu)",
          cursor: "pointer",
          textDecoration: "underline",
        }}
      >
        Back to login
      </button>
    </div>
  );
}
