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

export function assertTurnstileSiteKey(siteKey: string, isProd: boolean): string | null {
  const trimmed = siteKey.trim();
  if (!trimmed) {
    if (isProd) {
      throw new TurnstileClientError(
        "UNAVAILABLE",
        "Security verification is not configured on this client. Please contact support.",
      );
    }
    return null;
  }
  return trimmed;
}

export async function executeWithTurnstileRetry(
  runAttempt: (forceReset: boolean) => Promise<string | undefined>,
): Promise<string | undefined> {
  try {
    return await runAttempt(false);
  } catch (err) {
    if (
      err instanceof TurnstileClientError &&
      (err.code === "EXPIRED" || err.code === "FAILED" || err.code === "TIMEOUT")
    ) {
      return runAttempt(true);
    }
    throw err;
  }
}
