/**
 * CHATOOOR — frontend game layer.
 * Preserves the original design system and derived helpers while supporting
 * 7 dynamic categories (ps, ctf, ai, dev, uiux, design, social-media) and configurable submission types.
 */

export type TrackKey = "ps" | "ctf" | "ai" | "dev" | "uiux" | "design" | "social-media" | string;
export type DiffKey = "easy" | "medium" | "hard";
export type SubStatus = "pending" | "accepted" | "rejected";
export type QuestState = "new" | "pending" | "accepted" | "rejected" | "unknown";
export type SubmissionType = "flag" | "github_url" | "figma_url" | "design_url" | "colab_url" | "url" | "code";

export interface Category {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  description: string;
  icon: string;
  colorKey: "B" | "R" | "Y" | "G";
  defaultSubmissionType: SubmissionType;
  isActive: boolean;
  order: number;
  challengeCount?: number;
  activeChallengeCount?: number;
}

export interface ChallengeResource {
  title: string;
  url: string;
  type?: string;
  description?: string;
  isManualUpload?: boolean;
}

export interface Submission {
  status: SubStatus;
  points?: number;
  link?: string;
  flag?: string;
  submissionType?: string;
  explanation?: string;
  portfolioLink?: string;
  notes?: string;
  created_at?: string;
  id?: string;
}

export interface Challenge {
  id: string;
  type: TrackKey;
  categoryId?: string;
  difficulty: DiffKey;
  points: number;
  title: string;
  subtitle?: string;
  subTitle?: string;
  description?: string;
  fullDescription?: string;
  link?: string;
  estimatedTime?: string;
  learningObjectives?: string[];
  prerequisites?: string[];
  instructions?: string;
  expectedDeliverables?: string[];
  submissionType?: SubmissionType;
  resources?: ChallengeResource[];
  evaluationCriteria?: string[];
  categorySpecificData?: Record<string, any>;
  deadline?: string | null;
  hints?: { id?: string; index?: number; cost: number; text?: string; content?: string; isOpen?: boolean }[];
  submissions?: Submission[] | null;
  isActive?: boolean;
  isArchived?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Player {
  id: string;
  nick_name: string;
  points: number;
  full_name?: string;
  email?: string;
  avatarUrl?: string | null;
}

export interface Tier {
  key: string;
  name: string;
  min: number;
  pips: number;
}

export interface TierInfo extends Tier {
  index: number;
  next: Tier | null;
  toNext: number;
  pct: number;
}

/** Tunable tier thresholds (points). Rookie → Coder → Hacker → Legend */
export const TIERS: Tier[] = [
  { key: "rookie", name: "Rookie", min: 0, pips: 1 },
  { key: "coder", name: "Coder", min: 150, pips: 2 },
  { key: "hacker", name: "Hacker", min: 400, pips: 3 },
  { key: "legend", name: "Legend", min: 900, pips: 4 },
];

export function tierFor(p: number): TierInfo {
  let i = TIERS.length - 1;
  while (i > 0 && p < TIERS[i].min) i--;
  const t = TIERS[i];
  const n = TIERS[i + 1];
  return {
    ...t,
    index: i,
    next: n || null,
    toNext: n ? n.min - p : 0,
    pct: n ? Math.round(((p - t.min) / (n.min - t.min)) * 100) : 100,
  };
}

export const TRACK: Record<
  string,
  { label: string; short: string; icon: string; k: "B" | "R" | "Y" | "G"; field: "link" | "flag" }
> = {
  ps: { label: "Problem Solving", short: "PS", icon: "code-xml", k: "B", field: "link" },
  ctf: { label: "Cybersecurity", short: "CTF", icon: "shield", k: "R", field: "flag" },
  ai: { label: "AI / ML", short: "AI", icon: "brain", k: "G", field: "link" },
  dev: { label: "Development", short: "DEV", icon: "globe", k: "Y", field: "link" },
  uiux: { label: "UI/UX Design", short: "UI/UX", icon: "mouse-pointer-2", k: "B", field: "link" },
  design: { label: "Design", short: "DESIGN", icon: "image", k: "Y", field: "link" },
  "social-media": { label: "Social Media", short: "SOCIAL", icon: "megaphone", k: "R", field: "link" },
};

export function normalizeTrackSlug(value?: string | null): string {
  if (!value) return "";
  const cleaned = value.trim().toLowerCase().replace(/[\s/_-]+/g, "");
  if (cleaned === "uiux" || cleaned === "uiuxdesign") return "uiux";
  if (cleaned === "socialmedia") return "social-media";
  return value.trim().toLowerCase();
}

export function trackInfo(type: string, categories?: Category[]) {
  const norm = normalizeTrackSlug(type);
  const cat = categories?.find((c) => normalizeTrackSlug(c.slug) === norm);
  if (cat) {
    return {
      label: cat.name,
      short: cat.shortName,
      icon: cat.icon || "code-xml",
      k: (cat.colorKey || "B") as "B" | "R" | "Y" | "G",
      field: (cat.defaultSubmissionType === "flag" ? "flag" : "link") as "link" | "flag",
    };
  }
  return TRACK[norm] || TRACK[type] || { label: type.toUpperCase(), short: type.toUpperCase(), icon: "code-xml", k: "B", field: "link" as const };
}

export const DIFF: Record<DiffKey, { label: string; n: number }> = {
  easy: { label: "Easy", n: 1 },
  medium: { label: "Medium", n: 2 },
  hard: { label: "Hard", n: 3 },
};

/** accepted > pending > rejected > new. 'unknown' when submissions isn't returned. */
export function stateOf(subs: Submission[] | null | undefined): QuestState {
  if (!Array.isArray(subs)) return "unknown";
  if (!subs.length) return "new";
  if (subs.some((s) => s.status === "accepted")) return "accepted";
  if (subs.some((s) => s.status === "pending")) return "pending";
  return "rejected";
}

const KEYS = ["B", "R", "Y", "G"] as const;
export type HueKey = (typeof KEYS)[number];

export function hue(s: string): HueKey {
  let h = 0;
  for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return KEYS[h % 4];
}

export function initials(s: string): string {
  const w = String(s)
    .replace(/[^a-zA-Z0-9 ._-]/g, "")
    .split(/[ ._-]+/)
    .filter(Boolean);
  if (!w.length) return "?";
  if (w.length > 1) return (w[0][0] + w[1][0]).toUpperCase();
  const cap = w[0].slice(1).match(/[A-Z]/);
  return (w[0][0] + (cap ? cap[0] : w[0][1] || "")).toUpperCase();
}

export function rank(players: Player[], id: string) {
  const sorted = [...players].sort((a, b) => b.points - a.points);
  const i = sorted.findIndex((p) => p.id === id);
  const me = sorted[i] || { id, nick_name: "", points: 0 };
  const above = i > 0 ? sorted[i - 1] : null;
  return {
    rank: i + 1,
    me,
    above,
    gap: above ? above.points - me.points + 1 : 0,
    sorted,
  };
}

/** `m ago` / `h ago` / `d ago` */
export function rel(iso: string, now: number = Date.now()): string {
  const m = Math.round((now - Date.parse(iso)) / 60000);
  if (!isFinite(m)) return "";
  if (m < 60) return m + "m ago";
  const h = Math.round(m / 60);
  if (h < 24) return h + "h ago";
  return Math.round(h / 24) + "d ago";
}

/** Consecutive days of submissions ending today or yesterday. 0 when there are no timestamps. */
export function streakOf(challenges: Challenge[]): number {
  const days = new Set<string>();
  let any = false;
  for (const c of challenges) {
    for (const s of c.submissions || []) {
      if (!s.created_at || s.created_at === "just") continue;
      const t = Date.parse(s.created_at);
      if (!isFinite(t)) continue;
      any = true;
      days.add(new Date(t).toISOString().slice(0, 10));
    }
  }
  if (!any) return 0;
  const key = (d: Date) => d.toISOString().slice(0, 10);
  const today = new Date();
  const start = days.has(key(today))
    ? today
    : (() => {
        const y = new Date(today);
        y.setDate(y.getDate() - 1);
        return days.has(key(y)) ? y : null;
      })();
  if (!start) return 0;
  let n = 0;
  const cur = new Date(start);
  while (days.has(key(cur))) {
    n++;
    cur.setDate(cur.getDate() - 1);
  }
  return n;
}

/** Track submit fills, as specified in the design system. */
export const TRACK_FILL: Record<string, [string, string]> = {
  ps: ["#1A73E8", "#174EA6"],
  ctf: ["#D93025", "#A50E0E"],
  ai: ["#188038", "#0D652D"],
  dev: ["#C48F00", "#8A5A00"],
  uiux: ["#1A73E8", "#174EA6"],
  design: ["#C48F00", "#8A5A00"],
  "social-media": ["#D93025", "#A50E0E"],
};

export function detectDesignPlatform(rawUrl: string): "Google Drive" | "Canva" | "Figma" | null {
  try {
    const u = new URL(rawUrl.trim());
    const host = u.hostname.toLowerCase().replace(/\.$/, "");
    if (host === "drive.google.com" || host === "docs.google.com") return "Google Drive";
    if (host === "canva.com" || host.endsWith(".canva.com")) return "Canva";
    if (host === "figma.com" || host.endsWith(".figma.com")) return "Figma";
    return null;
  } catch {
    return null;
  }
}

/** Flag / Figma / GitHub / Colab link validation. */
export function validate(
  type: TrackKey,
  raw: string,
  submissionType?: SubmissionType,
): { ok: boolean; empty?: boolean; msg?: string; host?: string | null } {
  const v = raw.trim();
  if (!v) return { ok: false, empty: true };
  if (type === "ctf" || submissionType === "flag") {
    const ok = /^gdgbatna\{[^\s{}]+\}$/.test(v);
    return {
      ok,
      msg: ok
        ? "Format looks right. Flags are case-sensitive."
        : !v.startsWith("gdgbatna{")
          ? "Flags start with gdgbatna{"
          : !v.endsWith("}")
            ? "Almost: close it with }"
            : "No spaces or extra braces inside the flag.",
    };
  }
  let u: URL;
  try {
    u = new URL(v);
  } catch {
    return {
      ok: false,
      msg:
        type === "uiux" || submissionType === "figma_url"
          ? "Paste a full Figma URL starting with https://www.figma.com/design/..."
          : "Paste a full URL starting with https://",
    };
  }
  const host = u.hostname.replace(/^www\./, "");
  if (type === "design" || submissionType === "design_url") {
    if (u.protocol !== "https:") {
      return { ok: false, host: null, msg: "Design Project URL must start with https://." };
    }
    if (u.username || u.password) {
      return { ok: false, host: null, msg: "Design Project URL must not contain credentials." };
    }
    const platform = detectDesignPlatform(v);
    if (!platform) {
      return {
        ok: false,
        host: null,
        msg: "Please enter a valid HTTPS link from Google Drive, Canva, or Figma.",
      };
    }
    if (!u.pathname || u.pathname === "/") {
      return {
        ok: false,
        host: null,
        msg: `Please provide a direct ${platform} project or file link.`,
      };
    }
    return {
      ok: true,
      host: platform,
      msg: `Valid ${platform} link. Make sure your link is accessible to reviewers.`,
    };
  }
  if (type === "uiux" || submissionType === "figma_url") {
    const isFigma = /^https:\/\/(www\.)?figma\.com\/(design|file|proto|board|slides)\/[A-Za-z0-9]+/i.test(v);
    return {
      ok: isFigma,
      host: isFigma ? "Figma design" : null,
      msg: isFigma
        ? "Valid Figma link. Ensure view access is set to Anyone with the link."
        : "Please enter a valid Figma URL (e.g. https://www.figma.com/design/...).",
    };
  }
  const label =
    host === "github.com"
      ? "GitHub repo"
      : host === "colab.research.google.com"
        ? "Colab notebook"
        : host === "figma.com"
          ? "Figma design"
          : null;
  return {
    ok: true,
    host: label,
    msg: label ? "Looks good. Make sure it’s public." : "Link accepted. GitHub or Colab works best for reviewers.",
  };
}

export const SEEN_WINS = "ym:seenWins";
export const LAST_RANK = "ym:lastRank";
