"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import AdminShell from "./AdminShell";
import Icon from "@/components/ui/Icon";
import {
  fetchAdminHintUsages,
  type HintUsageEntry,
  type HintUsageSummary,
} from "@/lib/api";
import { useAdminChallenges } from "@/lib/useData";

function formatDateTime(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function HintUsagesView() {
  const { data: challenges } = useAdminChallenges({ status: "all" });

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 250);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["admin-hint-usages", debouncedSearch, challengeId, from, to, page],
    queryFn: () =>
      fetchAdminHintUsages({
        search: debouncedSearch || undefined,
        challengeId: challengeId || undefined,
        from: from || undefined,
        to: to || undefined,
        page,
        limit: 20,
      }),
    staleTime: 15_000,
  });

  const rows: HintUsageEntry[] = data?.data ?? [];
  const pagination = data?.pagination;
  const summary: HintUsageSummary = data?.summary ?? {
    totalUsages: 0,
    totalPointsDeducted: 0,
    uniqueUsers: 0,
  };

  const hasFilters = Boolean(search || challengeId || from || to);

  return (
    <AdminShell title="Hint Usage">
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {/* Summary cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: 12,
          }}
        >
          <div
            style={{
              padding: "16px 18px",
              borderRadius: 16,
              background: "var(--s1)",
              border: "1px solid var(--ln)",
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".06em", color: "var(--fg3)" }}>
              TOTAL HINTS UNLOCKED
            </div>
            <div style={{ fontFamily: "var(--fd)", fontWeight: 800, fontSize: 26, marginTop: 6 }}>
              {summary.totalUsages.toLocaleString()}
            </div>
          </div>

          <div
            style={{
              padding: "16px 18px",
              borderRadius: 16,
              background: "var(--Ys)",
              border: "1px solid rgba(251,188,4,.35)",
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".06em", color: "var(--Yt)" }}>
              PERMANENT POINTS DEDUCTED
            </div>
            <div style={{ fontFamily: "var(--fd)", fontWeight: 800, fontSize: 26, marginTop: 6, color: "var(--Yt)" }}>
              −{summary.totalPointsDeducted.toLocaleString()} pts
            </div>
          </div>

          <div
            style={{
              padding: "16px 18px",
              borderRadius: 16,
              background: "var(--s1)",
              border: "1px solid var(--ln)",
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".06em", color: "var(--fg3)" }}>
              UNIQUE PARTICIPANTS
            </div>
            <div style={{ fontFamily: "var(--fd)", fontWeight: 800, fontSize: 26, marginTop: 6 }}>
              {summary.uniqueUsers.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Filters */}
        <div
          style={{
            padding: 14,
            borderRadius: 16,
            background: "var(--s1)",
            border: "1px solid var(--ln)",
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
          }}
        >
          <div
            style={{
              flex: "1 1 220px",
              height: 40,
              borderRadius: 10,
              background: "var(--bg)",
              border: "1px solid var(--ln2)",
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "0 12px",
            }}
          >
            <Icon n="search" s={16} style={{ color: "var(--fg3)" }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user or challenge..."
              aria-label="Search hint usages"
              style={{
                flex: 1,
                border: 0,
                outline: 0,
                background: "transparent",
                color: "var(--fg)",
                font: "400 13.5px var(--fu)",
              }}
            />
          </div>

          <select
            value={challengeId}
            onChange={(e) => {
              setChallengeId(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by challenge"
            style={{
              height: 40,
              borderRadius: 10,
              background: "var(--bg)",
              border: "1px solid var(--ln2)",
              color: "var(--fg)",
              padding: "0 12px",
              font: "400 13.5px var(--fu)",
              maxWidth: 260,
            }}
          >
            <option value="">All challenges</option>
            {(challenges ?? []).map((ch) => (
              <option key={ch.id} value={ch.id}>
                {ch.title}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            style={{
              height: 40,
              borderRadius: 10,
              background: "var(--bg)",
              border: "1px solid var(--ln2)",
              color: "var(--fg)",
              padding: "0 10px",
              font: "400 13px var(--fu)",
            }}
          />

          <input
            type="date"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            style={{
              height: 40,
              borderRadius: 10,
              background: "var(--bg)",
              border: "1px solid var(--ln2)",
              color: "var(--fg)",
              padding: "0 10px",
              font: "400 13px var(--fu)",
            }}
          />

          {hasFilters ? (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setDebouncedSearch("");
                setChallengeId("");
                setFrom("");
                setTo("");
                setPage(1);
              }}
              style={{
                height: 40,
                padding: "0 12px",
                borderRadius: 10,
                border: "1px solid var(--ln2)",
                background: "var(--s2)",
                color: "var(--fg)",
                font: "600 13px var(--fu)",
                cursor: "pointer",
              }}
            >
              Clear
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => void refetch()}
            style={{
              height: 40,
              padding: "0 12px",
              borderRadius: 10,
              border: "1px solid var(--ln2)",
              background: "transparent",
              color: "var(--fg2)",
              font: "600 13px var(--fu)",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Icon n="refresh-cw" s={14} />
            Refresh
          </button>
        </div>

        {/* Table */}
        <div
          style={{
            borderRadius: 16,
            background: "var(--s1)",
            border: "1px solid var(--ln)",
            overflow: "hidden",
          }}
        >
          {isLoading ? (
            <div style={{ padding: 28, color: "var(--fg3)", fontSize: 14 }}>
              Loading hint usage records...
            </div>
          ) : isError ? (
            <div style={{ padding: 28, color: "var(--Rt)", fontSize: 14 }}>
              Failed to load hint usage records.
            </div>
          ) : rows.length === 0 ? (
            <div style={{ padding: 32, textAlign: "center", color: "var(--fg3)", fontSize: 14 }}>
              No hint usage records found.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr
                    style={{
                      textAlign: "left",
                      borderBottom: "1px solid var(--ln)",
                      background: "var(--bg2)",
                      color: "var(--fg3)",
                      fontSize: 11.5,
                      textTransform: "uppercase",
                      letterSpacing: ".05em",
                    }}
                  >
                    <th style={{ padding: "12px 16px" }}>User</th>
                    <th style={{ padding: "12px 16px" }}>Challenge</th>
                    <th style={{ padding: "12px 16px" }}>Hint</th>
                    <th style={{ padding: "12px 16px" }}>Points Deducted</th>
                    <th style={{ padding: "12px 16px" }}>Penalty</th>
                    <th style={{ padding: "12px 16px" }}>Used At</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} style={{ borderBottom: "1px solid var(--ln)" }}>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 700 }}>{r.user?.full_name || r.user?.nick_name}</div>
                        <div style={{ fontSize: 12, color: "var(--fg3)" }}>
                          @{r.user?.nick_name} · {r.user?.email}
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ fontWeight: 600 }}>{r.challenge?.title || "—"}</div>
                        <div style={{ fontSize: 12, color: "var(--fg3)" }}>
                          {(r.challenge?.type || "").toUpperCase()} · {r.challenge?.points ?? 0} pts
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px", fontFamily: "var(--fm)", fontWeight: 600 }}>
                        Hint #{r.hintIndex + 1}
                      </td>
                      <td style={{ padding: "12px 16px", fontFamily: "var(--fd)", fontWeight: 800, color: "var(--Rt)" }}>
                        −{r.pointsDeducted} pts
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <span
                          style={{
                            fontSize: 11,
                            fontWeight: 800,
                            padding: "3px 8px",
                            borderRadius: 6,
                            background: "var(--s2)",
                            color: "var(--fg2)",
                          }}
                        >
                          PERMANENT
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", color: "var(--fg2)", whiteSpace: "nowrap" }}>
                        {formatDateTime(r.usedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination && pagination.totalPages > 1 ? (
            <div
              style={{
                padding: "12px 16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderTop: "1px solid var(--ln)",
                fontSize: 13,
              }}
            >
              <span style={{ color: "var(--fg3)" }}>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} records)
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  style={{
                    height: 34,
                    padding: "0 12px",
                    borderRadius: 8,
                    border: "1px solid var(--ln2)",
                    background: "transparent",
                    color: "var(--fg)",
                    cursor: pagination.page <= 1 ? "not-allowed" : "pointer",
                    opacity: pagination.page <= 1 ? 0.5 : 1,
                  }}
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  style={{
                    height: 34,
                    padding: "0 12px",
                    borderRadius: 8,
                    border: "1px solid var(--ln2)",
                    background: "transparent",
                    color: "var(--fg)",
                    cursor: pagination.page >= pagination.totalPages ? "not-allowed" : "pointer",
                    opacity: pagination.page >= pagination.totalPages ? 0.5 : 1,
                  }}
                >
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </AdminShell>
  );
}
