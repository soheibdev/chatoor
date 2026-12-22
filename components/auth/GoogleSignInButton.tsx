"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fetchGoogleNonce } from "@/lib/api";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    nonce?: string;
    callback: (response: GoogleCredentialResponse) => void;
    ux_mode?: "popup" | "redirect";
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: "standard" | "icon";
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with" | "signin";
      shape?: "rectangular" | "pill" | "circle" | "square";
      logo_alignment?: "left" | "center";
      width?: number;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let gisScriptPromise: Promise<void> | null = null;

function loadGisScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gisScriptPromise) return gisScriptPromise;

  gisScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      if (window.google?.accounts?.id) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener(
        "error",
        () => {
          gisScriptPromise = null;
          reject(new Error("Failed to load Google Sign-In"));
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisScriptPromise = null;
      reject(new Error("Failed to load Google Sign-In"));
    };
    document.head.appendChild(script);
  });

  return gisScriptPromise;
}

export function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

interface GoogleSignInButtonProps {
  onStart?: () => void;
  onCredential: (idToken: string) => Promise<void>;
  onError: (message: string) => void;
  disabled?: boolean;
}

export function GoogleSignInButton({ onStart, onCredential, onError, disabled = false }: GoogleSignInButtonProps) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() || "";
  const overlayRef = useRef<HTMLDivElement>(null);
  const onStartRef = useRef(onStart);
  const onCredentialRef = useRef(onCredential);
  const onErrorRef = useRef(onError);
  const inFlightRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<"idle" | "connecting" | "verifying">("idle");
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    onStartRef.current = onStart;
    onCredentialRef.current = onCredential;
    onErrorRef.current = onError;
  }, [onStart, onCredential, onError]);

  const initGoogleButton = useCallback(async () => {
    if (!clientId || !overlayRef.current) return;

    try {
      const [nonce] = await Promise.all([fetchGoogleNonce(), loadGisScript()]);
      const gsi = window.google?.accounts?.id;
      const container = overlayRef.current;
      if (!gsi || !container) return;

      const handleResponse = async (response: GoogleCredentialResponse) => {
        if (!response.credential) {
          inFlightRef.current = false;
          setPhase("idle");
          onErrorRef.current("Google sign-in was cancelled or returned no credential.");
          return;
        }
        inFlightRef.current = true;
        setPhase("verifying");
        try {
          await onCredentialRef.current(response.credential);
        } finally {
          inFlightRef.current = false;
          setPhase("idle");
          fetchGoogleNonce()
            .then((freshNonce) => {
              window.google?.accounts?.id?.initialize({
                client_id: clientId,
                nonce: freshNonce,
                ux_mode: "popup",
                auto_select: false,
                cancel_on_tap_outside: true,
                callback: handleResponse,
              });
            })
            .catch(() => {});
        }
      };

      gsi.initialize({
        client_id: clientId,
        nonce,
        ux_mode: "popup",
        auto_select: false,
        cancel_on_tap_outside: true,
        callback: handleResponse,
      });

      container.innerHTML = "";
      const width = Math.min(Math.max(container.parentElement?.offsetWidth || 380, 240), 400);
      gsi.renderButton(container, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        logo_alignment: "center",
        width,
      });
      setReady(true);
    } catch {
      setReady(false);
    }
  }, [clientId]);

  useEffect(() => {
    void initGoogleButton();
  }, [initGoogleButton]);

  useEffect(() => {
    if (phase !== "connecting") return;
    const restoreIfCancelled = () => {
      // If user closed the Google popup without signing in, restore button after grace window
      setTimeout(() => {
        if (!inFlightRef.current) {
          setPhase((cur) => (cur === "connecting" ? "idle" : cur));
        }
      }, 900);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") restoreIfCancelled();
    };
    window.addEventListener("focus", restoreIfCancelled);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", restoreIfCancelled);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [phase]);

  const busy = phase !== "idle";
  const isDisabled = disabled || busy;
  const label =
    phase === "connecting"
      ? "Connecting to Google…"
      : phase === "verifying"
        ? "Signing in…"
        : "Continue with Google";

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClickCapture={() => {
        if (ready && !isDisabled) {
          setPhase("connecting");
          onStartRef.current?.();
        }
      }}
      style={{ position: "relative", width: "100%", height: 50 }}
    >
      <button
        type="button"
        disabled={isDisabled}
        aria-busy={busy}
        onClick={() => {
          if (!clientId) {
            onError("Google Sign-In is not configured (missing NEXT_PUBLIC_GOOGLE_CLIENT_ID).");
          } else if (!ready) {
            onError("Google Sign-In is still initializing. Please try again in a moment.");
          }
        }}
        style={{
          width: "100%",
          height: 50,
          borderRadius: 14,
          border: `1px solid ${hovered && !isDisabled ? "var(--B)" : "var(--ln2)"}`,
          background: hovered && !isDisabled ? "var(--s2)" : "var(--bg)",
          color: "var(--fg)",
          font: "700 15px var(--fu)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          cursor: isDisabled ? "not-allowed" : "pointer",
          opacity: isDisabled ? 0.65 : 1,
          transition: "border-color .15s, background .15s, opacity .15s",
        }}
      >
        <GoogleIcon />
        <span>{label}</span>
      </button>

      {clientId && (
        <div
          ref={overlayRef}
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.001,
            overflow: "hidden",
            display: ready ? "flex" : "none",
            alignItems: "center",
            justifyContent: "center",
            pointerEvents: isDisabled ? "none" : "auto",
          }}
        />
      )}
    </div>
  );
}
