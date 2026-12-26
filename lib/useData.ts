"use client";

import { useQuery } from "@tanstack/react-query";
import * as API from "./api";
import type { Category, Challenge, Player } from "./game";
import {
  sampleAdminSubmissions,
  sampleChallenges,
  sampleParticipants,
  samplePlayers,
  shouldFallback,
} from "./sample";

const DEFAULT_CATEGORIES_FALLBACK: Category[] = [
  { id: "cat-ai", slug: "ai", name: "AI / ML", shortName: "AI", description: "AI & ML challenges", icon: "brain", colorKey: "G", defaultSubmissionType: "colab_url", isActive: true, order: 1 },
  { id: "cat-ps", slug: "ps", name: "Problem Solving", shortName: "PS", description: "Algorithmic challenges", icon: "code-xml", colorKey: "B", defaultSubmissionType: "github_url", isActive: true, order: 2 },
  { id: "cat-ctf", slug: "ctf", name: "Cybersecurity (CTF)", shortName: "CTF", description: "Security challenges", icon: "shield", colorKey: "R", defaultSubmissionType: "flag", isActive: true, order: 3 },
  { id: "cat-dev", slug: "dev", name: "Development", shortName: "DEV", description: "Software & Web Dev", icon: "globe", colorKey: "Y", defaultSubmissionType: "github_url", isActive: true, order: 4 },
  { id: "cat-uiux", slug: "uiux", name: "UI/UX Design", shortName: "UI/UX", description: "Design & Figma challenges", icon: "mouse-pointer-2", colorKey: "B", defaultSubmissionType: "figma_url", isActive: true, order: 5 },
  { id: "cat-design", slug: "design", name: "Design", shortName: "DESIGN", description: "Graphic design, branding & creative assets", icon: "image", colorKey: "Y", defaultSubmissionType: "design_url", isActive: true, order: 6 },
  { id: "cat-social-media", slug: "social-media", name: "Social Media", shortName: "SOCIAL", description: "Social media marketing, content strategy, branding & community growth", icon: "megaphone", colorKey: "R", defaultSubmissionType: "url", isActive: true, order: 7 },
];

export function useCategories(all = false) {
  return useQuery({
    queryKey: ["categories", all],
    queryFn: async (): Promise<Category[]> => {
      try {
        const cats = await API.fetchCategories(all);
        return cats && cats.length > 0 ? cats : DEFAULT_CATEGORIES_FALLBACK;
      } catch (err) {
        if (shouldFallback(err)) return DEFAULT_CATEGORIES_FALLBACK;
        return DEFAULT_CATEGORIES_FALLBACK;
      }
    },
    staleTime: 60_000,
  });
}

/** The existing query key and params are preserved: ["challange", type, difficulty, search, page] */
export function useChallenges(params: API.ChallengeParams) {
  const q = useQuery({
    queryKey: ["challange", params.type ?? "", params.difficulty ?? "", params.search ?? "", params.page ?? 1],
    queryFn: async (): Promise<{ items: Challenge[]; totalPages: number }> => {
      try {
        const res = await API.fetchChallenges({ ...params, limit: params.limit ?? 100 });
        return { items: res.data ?? [], totalPages: res.pagination?.totalPages ?? 1 };
      } catch (err) {
        if (shouldFallback(err)) return { items: sampleChallenges, totalPages: 1 };
        throw err;
      }
    },
    placeholderData: (prev) => prev,
    staleTime: 30_000,
  });
  return { ...q, data: q.data?.items, pageCount: q.data?.totalPages ?? 1 };
}

/** Admin challenges hook with status filter and counts */
export function useAdminChallenges(params: API.ChallengeParams = {}) {
  const q = useQuery({
    queryKey: ["admin-challenges", params.type ?? "", params.difficulty ?? "", params.status ?? "", params.search ?? "", params.page ?? 1],
    queryFn: async (): Promise<{ items: Challenge[]; totalPages: number; total: number }> => {
      try {
        const res = await API.fetchChallenges({ ...params, limit: params.limit ?? 100 });
        return {
          items: res.data ?? [],
          totalPages: res.pagination?.totalPages ?? 1,
          total: res.pagination?.total ?? (res.data?.length ?? 0),
        };
      } catch (err) {
        if (shouldFallback(err)) return { items: sampleChallenges, totalPages: 1, total: sampleChallenges.length };
        throw err;
      }
    },
    placeholderData: (prev) => prev,
    staleTime: 15_000,
  });
  return { ...q, data: q.data?.items, total: q.data?.total ?? 0, pageCount: q.data?.totalPages ?? 1 };
}

/** Shared by the leaderboard page and the navbar player card. */
export function useLeaderBoard() {
  return useQuery({
    queryKey: ["leader-board"],
    queryFn: async (): Promise<Player[]> => {
      try {
        return (await API.fetchLeaderBoard()) ?? [];
      } catch (err) {
        if (shouldFallback(err)) return samplePlayers;
        throw err;
      }
    },
    staleTime: 30_000,
  });
}

export function useParticipants() {
  return useQuery({
    queryKey: ["participants"],
    queryFn: async (): Promise<API.Participant[]> => {
      try {
        return (await API.fetchParticipants()) ?? [];
      } catch (err) {
        if (shouldFallback(err)) return sampleParticipants;
        throw err;
      }
    },
    staleTime: 15_000,
  });
}

export function useAdminSubmissions() {
  return useQuery({
    queryKey: ["submissions"],
    queryFn: async (): Promise<API.AdminSubmission[]> => {
      try {
        return (await API.fetchSubmissions()) ?? [];
      } catch (err) {
        if (shouldFallback(err)) return sampleAdminSubmissions;
        throw err;
      }
    },
    staleTime: 15_000,
  });
}

export function useGlobalResources(params: {
  search?: string;
  category?: string;
  language?: string;
  difficulty?: string;
  resourceType?: string;
} = {}) {
  return useQuery({
    queryKey: [
      "global-resources",
      params.search ?? "",
      params.category ?? "",
      params.language ?? "",
      params.difficulty ?? "",
      params.resourceType ?? "",
    ],
    queryFn: async (): Promise<API.GlobalResource[]> => {
      const res = await API.fetchGlobalResources({ ...params, limit: 100 });
      return res.data ?? [];
    },
    staleTime: 30_000,
  });
}

export function useAdminGlobalResources() {
  return useQuery({
    queryKey: ["admin-global-resources"],
    queryFn: async (): Promise<API.GlobalResource[]> => {
      return (await API.fetchAllGlobalResourcesAdmin()) ?? [];
    },
    staleTime: 15_000,
  });
}

export function useAuditLogs(
  params: {
    page?: number;
    limit?: number;
    username?: string;
    action?: string;
    entityType?: string;
    actorRole?: string;
    from?: string;
    to?: string;
  },
  enabled = true,
) {
  return useQuery({
    queryKey: [
      "audit-logs",
      params.page ?? 1,
      params.username ?? "",
      params.action ?? "",
      params.entityType ?? "",
      params.actorRole ?? "",
      params.from ?? "",
      params.to ?? "",
    ],
    queryFn: async () => API.fetchAuditLogs(params),
    enabled,
    staleTime: 10_000,
  });
}
