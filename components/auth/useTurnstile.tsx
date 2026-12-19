"use client";

import { useCallback, useEffect, useRef } from "react";

export type TurnstileErrorCode =
  | "TIMEOUT"
  | "EXPIRED"
  | "SCRIPT_LOAD"
  | "FAILED"
  | "UNAVAILABLE";

export class TurnstileClientError extends Error {
  readonly code: TurnstileErrorCode;

  constructor(code: TurnstileErrorCode, message: string) {
    super(message);
    this.name = "TurnstileClientError";
    this.code = code;
  }
}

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
const SCRIPT_LOAD_TIMEOUT_MS = 12000;
const EXECUTE_TIMEOUT_MS = 30000;
const INTERACTIVE_TIMEOUT_MS = 90000;

let scriptLoadPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.turnstile) return Promise.resolve();
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
    );

    const cleanupFailure = (msg: string, removeTag?: HTMLScriptElement | null) => {
      scriptLoadPromise = null;
      if (removeTag && removeTag.parentNode) {
        removeTag.parentNode.removeChild(removeTag);
      }
      reject(new TurnstileClientError("SCRIPT_LOAD", msg));
    };

    const timer = setTimeout(() => {
      const tag = document.querySelector<HTMLScriptElement>(
        `script[src="${TURNSTILE_SCRIPT_SRC}"]`,
      );
      cleanupFailure(
        "Security verification script timed out while loading. Please check your connection and try again.",
        tag,
      );
    }, SCRIPT_LOAD_TIMEOUT_MS);

    if (existing) {
      if (window.turnstile) {
        clearTimeout(timer);
        resolve();
        return;
      }
      existing.addEventListener(
        "load",
        () => {
          clearTimeout(timer);
          if (window.turnstile) resolve();
          else cleanupFailure("Security verification failed to initialize.", existing);
        },
        { once: true },
      );
      existing.addEventListener(
        "error",
        () => {
          clearTimeout(timer);
          cleanupFailure("Failed to load Cloudflare Turnstile. Check your connection.", existing);
        },
        { once: true },
      );
      return;
    }

    const script = document.createElement("script");
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      clearTimeout(timer);
      if (window.turnstile) resolve();
      else cleanupFailure("Security verification failed to initialize.", script);
    };
    script.onerror = () => {
      clearTimeout(timer);
      cleanupFailure("Failed to load Cloudflare Turnstile. Check your connection.", script);
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export function useTurnstile() {
  const siteKey = process.env.NEXT_PUBLIC_CLOUDFLARE_TURNSTILE_SITE_KEY?.trim() || "";
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const needsResetRef = useRef(false);
  const pendingResolveRef = useRef<((token: string) => void) | null>(null);
  const pendingRejectRef = useRef<((err: Error) => void) | null>(null);
  const interactiveCallbackRef = useRef<(() => void) | null>(null);

  const setContainerVisible = useCallback((visible: boolean) => {
    const el = containerRef.current;
    if (!el) return;
    if (visible) {
      el.style.position = "static";
      el.style.width = "100%";
      el.style.height = "auto";
      el.style.minHeight = "70px";
      el.style.opacity = "1";
      el.style.pointerEvents = "auto";
      el.style.overflow = "visible";
      el.style.display = "flex";
      el.style.justifyContent = "center";
      el.style.margin = "4px 0";
      try {
        el.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } catch {
        /* ignore in non-browser/test environments */
      }
    } else {
      // Keep a 1x1 non-zero box so mobile browsers do not suspend iframe execution
      el.style.position = "absolute";
      el.style.width = "1px";
      el.style.height = "1px";
      el.style.minHeight = "1px";
      el.style.opacity = "0";
      el.style.pointerEvents = "none";
      el.style.overflow = "hidden";
      el.style.display = "block";
      el.style.margin = "0";
    }
  }, []);

  const ensureWidget = useCallback(async (): Promise<string | null> => {
    if (!siteKey) return null;
    await loadTurnstileScript();
    if (!window.turnstile || !containerRef.current) {
      throw new TurnstileClientError(
        "UNAVAILABLE",
        "Security verification is unavailable. Please refresh and try again.",
      );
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
        pendingRejectRef.current?.(
          new TurnstileClientError(
            "FAILED",
            `Security verification failed${detail}. Please try again.`,
          ),
        );
        pendingResolveRef.current = null;
        pendingRejectRef.current = null;
      },
      "expired-callback": () => {
        needsResetRef.current = true;
        setContainerVisible(false);
        pendingRejectRef.current?.(
          new TurnstileClientError(
            "EXPIRED",
            "Security verification expired. Please try again.",
          ),
        );
        pendingResolveRef.current = null;
        pendingRejectRef.current = null;
      },
      "before-interactive-callback": () => {
        setContainerVisible(true);
        interactiveCallbackRef.current?.();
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

  const executeOnce = useCallback(
    async (action: string, forceReset: boolean): Promise<string | undefined> => {
      if (!siteKey) return undefined;
      const widgetId = await ensureWidget();
      if (!widgetId || !window.turnstile) return undefined;

      if (needsResetRef.current || forceReset) {
        try {
          window.turnstile.reset(widgetId);
        } catch {
          /* ignore reset errors */
        }
        needsResetRef.current = false;
        // Brief pause after reset so slower mobile WebViews finish reinitializing the iframe
        await new Promise((r) => setTimeout(r, 50));
      }

      return new Promise<string>((resolve, reject) => {
        let timeout: ReturnType<typeof setTimeout>;

        const scheduleTimeout = (ms: number) => {
          clearTimeout(timeout);
          timeout = setTimeout(() => {
            needsResetRef.current = true;
            setContainerVisible(false);
            pendingResolveRef.current = null;
            pendingRejectRef.current = null;
            interactiveCallbackRef.current = null;
            reject(
              new TurnstileClientError(
                "TIMEOUT",
                "Security verification timed out. Please try again.",
              ),
            );
          }, ms);
        };

        scheduleTimeout(EXECUTE_TIMEOUT_MS);
        interactiveCallbackRef.current = () => {
          scheduleTimeout(INTERACTIVE_TIMEOUT_MS);
        };

        pendingResolveRef.current = (token) => {
          clearTimeout(timeout);
          interactiveCallbackRef.current = null;
          resolve(token);
        };
        pendingRejectRef.current = (err) => {
          clearTimeout(timeout);
          interactiveCallbackRef.current = null;
          reject(err);
        };

        try {
          window.turnstile!.execute(widgetId, { action });
        } catch {
          widgetIdRef.current = null;
          ensureWidget()
            .then((freshId) => {
              if (freshId && window.turnstile) {
                window.turnstile.execute(freshId, { action });
              } else {
                clearTimeout(timeout);
                reject(
                  new TurnstileClientError(
                    "UNAVAILABLE",
                    "Security verification is unavailable. Please try again.",
                  ),
                );
              }
            })
            .catch((err) => {
              clearTimeout(timeout);
              reject(err);
            });
        }
      });
    },
    [siteKey, ensureWidget, setContainerVisible],
  );

  const executeTurnstile = useCallback(
    async (action: string): Promise<string | undefined> => {
      try {
        return await executeOnce(action, false);
      } catch (err) {
        if (
          err instanceof TurnstileClientError &&
          (err.code === "EXPIRED" || err.code === "FAILED" || err.code === "TIMEOUT")
        ) {
          // One automatic reset & retry with a fresh token before surfacing an error
          return executeOnce(action, true);
        }
        throw err;
      }
    },
    [executeOnce],
  );

  const TurnstileContainer = useCallback(
    () => (
      <div
        ref={containerRef}
        style={{
          position: "absolute",
          width: 1,
          height: 1,
          minHeight: 1,
          opacity: 0,
          pointerEvents: "none",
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
