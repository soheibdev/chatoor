/**
 * API client. The contract is frozen: endpoints, payload shapes, field names, the
 * cookie auth flow, track keys (ps|ctf|ai) and statuses (pending|accepted|rejected)
 * are exactly those documented in FRONTEND_DEEP_ANALYSIS_REPORT.md §6.
 *
 * When the backend cannot be reached (offline review of this build), the hooks in
 * lib/useData.ts fall back to the design's sample content so every screen renders.
 */
import axios from "axios";
import { TurnstileClientError } from "@/components/auth/useTurnstile";
import type { Category, Challenge, ChallengeResource, Player, SubmissionType } from "./game";

export const API_BASE = process.env.NEXT_PUBLIC_API_BASE ?? "https://apidevchallenge.gdgbatna.com/";

export function resolveAvatarUrl(avatarUrl?: string | null): string | null {
  if (!avatarUrl) return null;
  const trimmed = avatarUrl.trim();
  if (!trimmed) return null;
  if (/^(https?:|blob:|data:)/i.test(trimmed)) return trimmed;
  return `${API_BASE.replace(/\/+$/, "")}/${trimmed.replace(/^\/+/, "")}`;
}

export const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: { total: number; page: number; limit: number; totalPages: number };
}

export interface MeUser {
  id: string;
  email: string;
  nick_name?: string;
  full_name?: string;
  role?: string;
  avatarUrl?: string | null;
}

/* ---------------- auth ---------------- */

export async function login(email: string, password: string, turnstileToken?: string) {
  const { data } = await api.post<ApiEnvelope<MeUser>>("/auth/login", { email, password, turnstileToken });
  return data;
}

export interface GoogleAuthResult {
  success: boolean;
  status: "authenticated" | "profile_incomplete";
  message?: string;
  data: MeUser | {
    email: string;
    fullName: string | null;
    avatarUrl: string | null;
    missingFields: string[];
  };
}

export async function fetchGoogleNonce() {
  const { data } = await api.get<ApiEnvelope<{ nonce: string }>>("/auth/google/nonce");
  return data.data.nonce;
}

export async function authenticateWithGoogle(idToken: string, turnstileToken?: string) {
  const { data } = await api.post<GoogleAuthResult>("/auth/google", { idToken, turnstileToken });
  return data;
}

export async function fetchPendingGoogleProfile() {
  const { data } = await api.get<
    ApiEnvelope<{
      email: string;
      fullName: string | null;
      avatarUrl: string | null;
      missingFields: string[];
    }>
  >("/auth/google/pending");
  return data.data;
}

export async function completeGoogleProfile(body: {
  nick_name: string;
  full_name?: string;
  avatar?: File | null;
  turnstileToken?: string;
}) {
  if (body.avatar) {
    const fd = new FormData();
    fd.append("nick_name", body.nick_name);
    if (body.full_name) fd.append("full_name", body.full_name);
    if (body.turnstileToken) fd.append("turnstileToken", body.turnstileToken);
    fd.append("avatar", body.avatar);
    const { data } = await api.post<ApiEnvelope<MeUser>>("/auth/google/complete", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  }
  const { data } = await api.post<ApiEnvelope<MeUser>>("/auth/google/complete", {
    nick_name: body.nick_name,
    full_name: body.full_name,
    turnstileToken: body.turnstileToken,
  });
  return data;
}

export async function linkGoogleAccount(body: { idToken?: string; password: string; turnstileToken?: string }) {
  const { data } = await api.post<ApiEnvelope<MeUser>>("/auth/google/link", body);
  return data;
}

export async function forgotPassword(email: string, turnstileToken?: string) {
  const { data } = await api.post<{ success: boolean; message: string }>("/auth/forgot-password", {
    email,
    turnstileToken,
  });
  return data;
}

export async function verifyResetOtp(email: string, otp: string, turnstileToken?: string) {
  const { data } = await api.post<{ success: boolean; message: string }>("/auth/verify-reset-otp", {
    email,
    otp,
    turnstileToken,
  });
  return data;
}

export async function resetPassword(email: string, otp: string, newPassword: string, turnstileToken?: string) {
  const { data } = await api.post<{ success: boolean; message: string }>("/auth/reset-password", {
    email,
    otp,
    newPassword,
    turnstileToken,
  });
  return data;
}

export async function fetchMe() {
  const { data } = await api.get<ApiEnvelope<MeUser>>("/auth/me");
  return data.data;
}

export interface UserProfile {
  id: string;
  full_name: string;
  nick_name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
  points: number;
  rank: number | null;
  totalParticipants: number;
  solvedCount: number;
  hasPassword: boolean;
  authProvider: string;
  googleLinked: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function fetchMyProfile() {
  const { data } = await api.get<ApiEnvelope<UserProfile>>("/users/me");
  return data.data;
}

export async function updateMyProfile(body: { nick_name?: string; full_name?: string }) {
  const { data } = await api.patch<ApiEnvelope<UserProfile>>("/users/me", body);
  return data;
}

export async function updateMyAvatar(file: File) {
  const fd = new FormData();
  fd.append("avatar", file);
  const { data } = await api.put<ApiEnvelope<UserProfile>>("/users/me/avatar", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

export async function removeMyAvatar() {
  const { data } = await api.delete<ApiEnvelope<UserProfile>>("/users/me/avatar");
  return data;
}

export async function changeMyPassword(body: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const { data } = await api.put<ApiEnvelope<UserProfile>>("/users/me/password", body);
  return data;
}

export async function setMyPassword(body: { newPassword: string; confirmPassword: string }) {
  const { data } = await api.post<ApiEnvelope<UserProfile>>("/users/me/set-password", body);
  return data;
}

export async function logoutRequest() {
  const { data } = await api.post<ApiEnvelope<unknown>>("/auth/logout", {});
  return data;
}

export async function requestRegistrationOtp(body: {
  full_name: string;
  nick_name: string;
  email: string;
  password: string;
  turnstileToken?: string;
}) {
  const { data } = await api.post<
    ApiEnvelope<{ expiresInSeconds: number; resendCooldownSeconds: number }>
  >("/participants/register/request-otp", {
    full_name: body.full_name,
    nick_name: body.nick_name,
    email: body.email,
    password: body.password,
    turnstileToken: body.turnstileToken,
  });
  return data;
}

export async function registerParticipant(body: {
  full_name: string;
  nick_name: string;
  email: string;
  password: string;
  otp: string;
  avatar?: File | null;
  turnstileToken?: string;
}) {
  if (body.avatar) {
    const fd = new FormData();
    fd.append("full_name", body.full_name);
    fd.append("nick_name", body.nick_name);
    fd.append("email", body.email);
    fd.append("password", body.password);
    fd.append("otp", body.otp);
    if (body.turnstileToken) fd.append("turnstileToken", body.turnstileToken);
    fd.append("avatar", body.avatar);
    const { data } = await api.post<ApiEnvelope<MeUser>>("/participants/register/verify-otp", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  }
  const { data } = await api.post<ApiEnvelope<MeUser>>("/participants/register/verify-otp", {
    full_name: body.full_name,
    nick_name: body.nick_name,
    email: body.email,
    password: body.password,
    otp: body.otp,
    turnstileToken: body.turnstileToken,
  });
  return data;
}

/* ---------------- participants (admin) ---------------- */

export interface Participant {
  id: string;
  points: number;
  nick_name: string;
  email: string;
  full_name: string;
}

export async function fetchParticipants() {
  const { data } = await api.get<ApiEnvelope<Participant[]>>("/participants");
  return data.data;
}

export async function updateParticipantPoints(userID: string, points: number) {
  const { data } = await api.put<ApiEnvelope<unknown>>("/participants", { userID, points });
  return data;
}

/* ---------------- categories ---------------- */

export async function fetchCategories(all = false) {
  const { data } = await api.get<ApiEnvelope<Category[]>>("/categories", {
    params: all ? { all: "true" } : undefined,
  });
  return data.data;
}

export async function createCategory(body: Omit<Category, "id" | "challengeCount">) {
  const { data } = await api.post<ApiEnvelope<Category>>("/categories", body);
  return data;
}

export async function updateCategory(id: string, body: Partial<Omit<Category, "id" | "slug" | "challengeCount">>) {
  const { data } = await api.put<ApiEnvelope<Category>>(`/categories/${id}`, body);
  return data;
}

export async function deleteCategory(id: string) {
  const { data } = await api.delete<ApiEnvelope<{ deleted: boolean; deactivated: boolean }>>(`/categories/${id}`);
  return data;
}

/* ---------------- challenges ---------------- */

export interface ChallengeParams {
  type?: string;
  difficulty?: string;
  search?: string;
  status?: "all" | "active" | "inactive" | "archived";
  page?: number;
  limit?: number;
}

export interface CreateChallengeInput {
  title: string;
  subTitle?: string;
  subtitle?: string;
  description?: string;
  fullDescription?: string;
  link?: string;
  type: string;
  categoryId?: string;
  difficulty: string;
  points: number;
  estimatedTime?: string;
  learningObjectives?: string[];
  prerequisites?: string[];
  instructions?: string;
  expectedDeliverables?: string[];
  submissionType?: SubmissionType;
  resources?: ChallengeResource[];
  evaluationCriteria?: string[];
  categorySpecificData?: Record<string, any>;
  deadline?: string;
  hints?: { cost?: number; content: string; isOpen?: boolean }[];
  flag?: string;
  flagHash?: string;
  isActive?: boolean;
  isArchived?: boolean;
}

export interface EditChallengeInput {
  title?: string;
  subTitle?: string;
  subtitle?: string;
  description?: string;
  fullDescription?: string;
  link?: string;
  type?: string;
  categoryId?: string;
  difficulty?: string;
  points?: number;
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
  hints?: { cost?: number; content: string; isOpen?: boolean }[];
  flag?: string;
  flagHash?: string;
  isActive?: boolean;
  isArchived?: boolean;
}

export async function fetchChallenges(params: ChallengeParams = {}) {
  const { data } = await api.get<ApiEnvelope<Challenge[]>>("/challenges", { params });
  return data;
}

export async function fetchChallengeById(id: string) {
  const { data } = await api.get<ApiEnvelope<Challenge>>(`/challenges/${id}`);
  return data.data;
}

export async function createChallenge(body: CreateChallengeInput) {
  const { data } = await api.post<ApiEnvelope<Challenge>>("/challenges", body);
  return data;
}

export async function updateChallenge(id: string, body: EditChallengeInput) {
  const { data } = await api.put<ApiEnvelope<Challenge>>(`/challenges/${id}`, body);
  return data;
}

export async function archiveChallenge(id: string) {
  const { data } = await api.put<ApiEnvelope<Challenge>>(`/challenges/${id}/archive`, {});
  return data;
}

export async function unarchiveChallenge(id: string) {
  const { data } = await api.put<ApiEnvelope<Challenge>>(`/challenges/${id}/unarchive`, {});
  return data;
}

export async function deleteChallenge(id: string) {
  const { data } = await api.delete<ApiEnvelope<{ deleted: boolean; deactivated?: boolean; message?: string }>>(`/challenges/${id}`);
  return data;
}

/** CTF sends { challengeID, flag }. UI/UX sends { challengeID, link, submissionType: 'figma_url', explanation, portfolioLink, notes }. */
export async function postSubmission(body: {
  challengeID: string;
  link?: string;
  flag?: string;
  submissionType?: string;
  explanation?: string;
  portfolioLink?: string;
  notes?: string;
}) {
  const { data } = await api.post<ApiEnvelope<unknown>>("/submissions", body);
  return data;
}

/* ---------------- submissions (admin) ---------------- */

export interface AdminSubmission {
  id: string;
  challengeID?: string;
  status: "pending" | "accepted" | "rejected";
  points?: number;
  link?: string | null;
  flag?: string | null;
  submissionType?: string | null;
  explanation?: string | null;
  portfolioLink?: string | null;
  notes?: string | null;
  created_at?: string;
  user?: { id: string; nick_name?: string; email?: string; full_name?: string };
  challenge?: Challenge;
}

export async function fetchSubmissions() {
  const { data } = await api.get<ApiEnvelope<AdminSubmission[]>>("/submissions");
  return data.data;
}

export async function updateSubmission(body: {
  SubmissionID: string;
  status?: string;
  link?: string | null;
  points?: number;
}) {
  const { data } = await api.put<ApiEnvelope<unknown>>("/submissions", body);
  return data;
}

/* ---------------- leaderboard ---------------- */

export async function fetchLeaderBoard() {
  const { data } = await api.get<ApiEnvelope<Player[]>>("/leader-board");
  return data.data;
}

/* ---------------- global resources ---------------- */

export interface GlobalResource {
  id: string;
  title: string;
  slug: string;
  description: string;
  url: string;
  resourceType: string;
  category: string;
  topic?: string | null;
  difficulty: string;
  language: string;
  hours?: string | null;
  rating?: string | null;
  free: boolean;
  thumbnailUrl?: string | null;
  tags: string[];
  author?: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export async function fetchGlobalResources(params: {
  search?: string;
  category?: string;
  resourceType?: string;
  difficulty?: string;
  language?: string;
  page?: number;
  limit?: number;
} = {}) {
  const { data } = await api.get<ApiEnvelope<GlobalResource[]>>("/global-resources", { params });
  return data;
}

export async function fetchAllGlobalResourcesAdmin() {
  const { data } = await api.get<ApiEnvelope<GlobalResource[]>>("/global-resources/admin/all", {
    params: { limit: 100 },
  });
  return data.data;
}

export async function createGlobalResource(body: Partial<GlobalResource>) {
  const { data } = await api.post<ApiEnvelope<GlobalResource>>("/global-resources", body);
  return data;
}

export async function updateGlobalResource(id: string, body: Partial<GlobalResource>) {
  const { data } = await api.put<ApiEnvelope<GlobalResource>>(`/global-resources/${id}`, body);
  return data;
}

export async function publishGlobalResource(id: string, isPublished: boolean) {
  const { data } = await api.put<ApiEnvelope<GlobalResource>>(`/global-resources/${id}/publish`, { isPublished });
  return data;
}

export async function deleteGlobalResource(id: string) {
  const { data } = await api.delete<ApiEnvelope<{ deleted: boolean }>>(`/global-resources/${id}`);
  return data;
}

/* ---------------- manager role & audit logs ---------------- */

export interface AuditLogEntry {
  id: string;
  actorId?: string | null;
  actorUsername: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  description: string;
  previousValues?: Record<string, any> | null;
  newValues?: Record<string, any> | null;
  metadata?: Record<string, any> | null;
  ipAddress?: string | null;
  createdAt: string;
}

export async function fetchAuditLogs(params: {
  page?: number;
  limit?: number;
  username?: string;
  action?: string;
  entityType?: string;
  actorRole?: string;
  from?: string;
  to?: string;
} = {}) {
  const { data } = await api.get<ApiEnvelope<AuditLogEntry[]>>("/audit-logs", { params });
  return data;
}

export async function changeUserRole(userID: string, role: string) {
  const { data } = await api.put<ApiEnvelope<{ id: string; nick_name: string; role: string }>>("/participants/role", {
    userID,
    role,
  });
  return data;
}

/* ---------------- hints & admin hint usages ---------------- */

export interface RevealHintResponse {
  alreadyUnlocked: boolean;
  pointsDeducted: number;
  remainingPoints: number;
  hint: {
    id: string;
    index: number;
    cost: number;
    text?: string;
    content?: string;
    isOpen: boolean;
    usedAt?: string;
  };
}

export async function revealChallengeHint(challengeId: string, hintIndex: number) {
  const { data } = await api.post<ApiEnvelope<RevealHintResponse>>(
    `/challenges/${challengeId}/hints/${hintIndex}/reveal`,
    {},
  );
  return data;
}

export interface HintUsageEntry {
  id: string;
  hintId: string;
  hintIndex: number;
  pointsDeducted: number;
  usedAt: string;
  user: {
    id: string;
    nick_name: string;
    full_name: string;
    email: string;
  };
  challenge: {
    id: string;
    title: string;
    type: string;
    points: number;
  };
}

export interface HintUsageSummary {
  totalUsages: number;
  totalPointsDeducted: number;
  uniqueUsers: number;
}

export async function fetchAdminHintUsages(params: {
  search?: string;
  userId?: string;
  challengeId?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
} = {}) {
  const { data } = await api.get<
    ApiEnvelope<HintUsageEntry[]> & { summary?: HintUsageSummary }
  >("/challenges/admin/hint-usages", { params });
  return data;
}

/* ---------------- errors ---------------- */

/** Maps axios and Turnstile failures onto clear user-facing error titles and messages. */
export function handleApiError(err: unknown): { t: string; m: string; status?: number } {
  if (err instanceof TurnstileClientError) {
    if (err.code === "TIMEOUT") {
      return { t: "Security verification timed out.", m: err.message };
    }
    if (err.code === "EXPIRED") {
      return { t: "Security verification expired.", m: err.message };
    }
    if (err.code === "SCRIPT_LOAD" || err.code === "UNAVAILABLE") {
      return { t: "Security check unavailable.", m: err.message };
    }
    return { t: "Security verification failed.", m: err.message };
  }

  const e = err as { response?: { status?: number; data?: { message?: string } }; message?: string };
  const status = e?.response?.status;
  const rawServer = e?.response?.data?.message;
  const server = Array.isArray(rawServer) ? rawServer.join(" ") : rawServer;

  if (status === 400) {
    if (server && /security verification/i.test(server)) {
      return { t: "Security verification required.", m: server, status };
    }
    return { t: "Check your details.", m: server || "Something in the form isn’t right.", status };
  }
  if (status === 401) return { t: "Wrong email or password.", m: "Check both and try again.", status };
  if (status === 403) {
    if (server && /security verification/i.test(server)) {
      return { t: "Security verification failed.", m: server, status };
    }
    return { t: "Not allowed.", m: server || "Your account can’t do that.", status };
  }
  if (status === 404) return { t: "Not found.", m: server || "That resource no longer exists.", status };
  if (status === 409) return { t: "Nickname already taken.", m: "Pick another one and try again.", status };
  if (status === 503) {
    return { t: "Service temporarily unavailable.", m: server || "Please try again in a moment.", status };
  }
  if (status && status >= 500) return { t: "The server stumbled.", m: "Try again in a moment.", status };
  return { t: "Couldn’t reach the arena.", m: server || "Check your connection and try again.", status };
}
