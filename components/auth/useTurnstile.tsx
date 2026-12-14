"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      execution?: "render" | "execute";
      appearance?: "always" | "execute" | "interaction-only";
      action?: string;
      callback?: (token: string) => void;
      "error-callback"?: (code?: string) => void;
      "expired-callback"?: () => void;
      "before-interactive-callback"?: () => void;
      "after-interactive-callback"?: () => void;
    },
  ) => string;
  execute: (widgetId: string, options?: { action?: string }) => void;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const TURNSTILE_SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SCRIPT_SRC}"]`);
    if (existing) {
      if (window.turnstile) {
        resolve();
        return;
      }
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("Failed to load Cloudflare Turnstile.")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Cloudflare Turnstile."));
    document.head.appendChild(script);
  });
}

export function useTurnstile() {
  const siteKey = process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY?.trim() || "";
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const needsResetRef = useRef(false);
  const pendingResolveRef = useRef<((token: string) => void) | null>(null);
  const pendingRejectRef = useRef<((err: Error) => void) | null>(null);
  const [interactiveVisible, setInteractiveVisible] = useState(false);

  const ensureWidget = useCallback(async (): Promise<string | null> => {
    if (!siteKey) return null;
    await loadTurnstileScript();
    if (!window.turnstile || !containerRef.current) {
      throw new Error("Security verification is unavailable. Please refresh and try again.");
    }
    if (widgetIdRef.current) {
      return widgetIdRef.current;
    }

    const widgetId = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      execution: "execute",
      appearance: "interaction-only",
      callback: (token: string) => {
        needsResetRef.current = true;
        setInteractiveVisible(false);
        pendingResolveRef.current?.(token);
        pendingResolveRef.current = null;
        pendingRejectRef.current = null;
      },
      "error-callback": (code?: string) => {
        needsResetRef.current = true;
        setInteractiveVisible(false);
        const detail = code ? ` (code ${code})` : "";
        pendingRejectRef.current?.(new Error(`Security verification failed${detail}. Please try again.`));
        pendingResolveRef.current = null;
        pendingRejectRef.current = null;
      },
      "expired-callback": () => {
        needsResetRef.current = true;
        setInteractiveVisible(false);
        pendingRejectRef.current?.(new Error("Security verification expired. Please try again."));
        pendingResolveRef.current = null;
        pendingRejectRef.current = null;
      },
      "before-interactive-callback": () => {
        setInteractiveVisible(true);
      },
      "after-interactive-callback": () => {
        setInteractiveVisible(false);
      },
    });

    widgetIdRef.current = widgetId;
    return widgetId;
  }, [siteKey]);

  useEffect(() => {
    if (!siteKey) return;
    void ensureWidget().catch(() => {});
    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          /* ignore */
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey, ensureWidget]);

  const executeTurnstile = useCallback(
    async (action: string): Promise<string | undefined> => {
      if (!siteKey) return undefined;
      const widgetId = await ensureWidget();
      if (!widgetId || !window.turnstile) return undefined;

      if (needsResetRef.current) {
        try {
          window.turnstile.reset(widgetId);
        } catch {
          /* ignore reset errors */
        }
        needsResetRef.current = false;
      }

      return new Promise<string>((resolve, reject) => {
        const timeout = setTimeout(() => {
          setInteractiveVisible(false);
          pendingResolveRef.current = null;
          pendingRejectRef.current = null;
          reject(new Error("Security verification timed out. Please try again."));
        }, 15000);

        pendingResolveRef.current = (token) => {
          clearTimeout(timeout);
          resolve(token);
        };
        pendingRejectRef.current = (err) => {
          clearTimeout(timeout);
          reject(err);
        };

        window.turnstile!.execute(widgetId, { action });
      });
    },
    [siteKey, ensureWidget],
  );

  const TurnstileContainer = useCallback(
    () => (
      <div
        ref={containerRef}
        style={{
          display: interactiveVisible ? "flex" : "block",
          justifyContent: "center",
          minHeight: interactiveVisible ? 70 : 0,
          height: interactiveVisible ? "auto" : 0,
          overflow: interactiveVisible ? "visible" : "hidden",
        }}
      />
    ),
    [interactiveVisible],
  );

  return {
    enabled: Boolean(siteKey),
    executeTurnstile,
    TurnstileContainer,
  };
}
