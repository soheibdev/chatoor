export const OTP_LENGTH = 6;

export function createEmptyOtpDigits(): string[] {
  return Array.from({ length: OTP_LENGTH }, () => "");
}

export function applyOtpInput(
  digits: string[],
  idx: number,
  raw: string,
): { digits: string[]; nextFocusIdx: number } {
  const cleaned = raw.replace(/\D/g, "");
  const next = [...digits];

  if (!cleaned) {
    next[idx] = "";
    return { digits: next, nextFocusIdx: idx };
  }

  if (cleaned.length === 1) {
    next[idx] = cleaned;
    return { digits: next, nextFocusIdx: Math.min(OTP_LENGTH - 1, idx + 1) };
  }

  // User typed a digit into a box that already held 1 digit (without selecting first)
  if (cleaned.length === 2 && digits[idx]?.length === 1) {
    const prev = digits[idx];
    const replacement = cleaned[0] === prev ? cleaned[1] : cleaned[0];
    next[idx] = replacement;
    return { digits: next, nextFocusIdx: Math.min(OTP_LENGTH - 1, idx + 1) };
  }

  // Autofill (e.g. one-time-code) or multi-digit paste via onChange
  if (cleaned.length >= OTP_LENGTH) {
    const full = cleaned.slice(0, OTP_LENGTH).split("");
    return { digits: full, nextFocusIdx: OTP_LENGTH - 1 };
  }

  for (let offset = 0; offset < cleaned.length && idx + offset < OTP_LENGTH; offset++) {
    next[idx + offset] = cleaned[offset];
  }
  return {
    digits: next,
    nextFocusIdx: Math.min(OTP_LENGTH - 1, idx + cleaned.length),
  };
}

export function applyOtpPaste(
  digits: string[],
  startIdx: number,
  rawText: string,
): { digits: string[]; nextFocusIdx: number } | null {
  const cleaned = rawText.replace(/\D/g, "").slice(0, OTP_LENGTH);
  if (!cleaned) return null;

  if (cleaned.length === OTP_LENGTH) {
    return {
      digits: cleaned.split(""),
      nextFocusIdx: OTP_LENGTH - 1,
    };
  }

  const next = [...digits];
  let lastFilled = startIdx;
  for (let offset = 0; offset < cleaned.length && startIdx + offset < OTP_LENGTH; offset++) {
    lastFilled = startIdx + offset;
    next[lastFilled] = cleaned[offset];
  }
  return {
    digits: next,
    nextFocusIdx: Math.min(OTP_LENGTH - 1, lastFilled),
  };
}

export function applyOtpBackspace(
  digits: string[],
  idx: number,
): { digits: string[]; nextFocusIdx: number } {
  const next = [...digits];
  if (next[idx]) {
    next[idx] = "";
    return { digits: next, nextFocusIdx: idx };
  }
  if (idx > 0) {
    next[idx - 1] = "";
    return { digits: next, nextFocusIdx: idx - 1 };
  }
  return { digits: next, nextFocusIdx: 0 };
}
