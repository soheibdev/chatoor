"use client";

import { useCallback, useEffect, useRef } from "react";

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

  const setContainerVisible = useCallback((visible: boolean) => {
    const el = containerRef.current;
    if (!el) return;
    el.style.display = visible ? "flex" : "block";
    el.style.justifyContent = "center";
    el.style.minHeight = visible ? "70px" : "0px";
    el.style.height = visible ? "auto" : "0px";
    el.style.overflow = visible ? "visible" : "hidden";
  }, []);

  const ensureWidget = useCallback(async (): Promise<string | null> => {
    if (!siteKey) return null;
    await loadTurnstileScript();
    if (!window.turnstile || !containerRef.current) {
      throw new Error("Security verification is unavailable. Please refresh and try again.");
    }
    if (widgetIdRef.current && containerRef.current.childElementCount > 0) {
      return widgetIdRef.current;
    }
    widgetIdRef.current = null;

    const widgetId = window.turnstile.render(containerRef.current, {
      sitekey: siteKey,
      execution: "execute",
      appearance: "interaction-only",
      callback: (token: string) => {
        needsResetRef.current = true;
        setContainerVisible(false);
        pendingResolveRef.current?.(token);
        pendingResolveRef.current = null;
        pendingRejectRef.current = null;
      },
      "error-callback": (code?: string) => {
        needsResetRef.current = true;
        setContainerVisible(false);
        const detail = code ? ` (code ${code})` : "";
        pendingRejectRef.current?.(new Error(`Security verification failed${detail}. Please try again.`));
        pendingResolveRef.current = null;
        pendingRejectRef.current = null;
      },
      "expired-callback": () => {
        needsResetRef.current = true;
        setContainerVisible(false);
        pendingRejectRef.current?.(new Error("Security verification expired. Please try again."));
        pendingResolveRef.current = null;
        pendingRejectRef.current = null;
      },
      "before-interactive-callback": () => {
        setContainerVisible(true);
      },
      "after-interactive-callback": () => {
        setContainerVisible(false);
      },
    });

    widgetIdRef.current = widgetId;
    return widgetId;
  }, [siteKey, setContainerVisible]);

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
          setContainerVisible(false);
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

        try {
          window.turnstile!.execute(widgetId, { action });
        } catch {
          // Recover cleanly if the widget container was detached during a re-render
          widgetIdRef.current = null;
          ensureWidget()
            .then((freshId) => {
              if (freshId && window.turnstile) {
                window.turnstile.execute(freshId, { action });
              } else {
                clearTimeout(timeout);
                reject(new Error("Security verification is unavailable. Please try again."));
              }
            })
            .catch((err) => {
              clearTimeout(timeout);
              reject(err);
            });
        }
      });
    },
    [siteKey, ensureWidget],
  );

  const TurnstileContainer = useCallback(
    () => (
      <div
        ref={containerRef}
        style={{
          display: "block",
          minHeight: 0,
          height: 0,
          overflow: "hidden",
        }}
      />
    ),
    [],
  );

  return {
    enabled: Boolean(siteKey),
    executeTurnstile,
    TurnstileContainer,
  };
}
