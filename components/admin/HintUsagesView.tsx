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
import useIsDesktop from "@/lib/useIsDesktop";

function formatDateTime(iso: string) {
  try {
    return new Date(iso).toLocaleString("en-US", {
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

function formatDeductedPoints(pts: number) {
  if (!pts || pts <= 0) return "0 pts";
  return `−${pts.toLocaleString()} pts`;
}

export default function HintUsagesView() {
  const desk = useIsDesktop();
  const { data: challenges } = useAdminChallenges({ status: "all" });

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [challengeId, setChallengeId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [fromFocused, setFromFocused] = useState(false);
  const [toFocused, setToFocused] = useState(false);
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
  const pad = desk ? "28px 36px" : "16px";

  return (
    <AdminShell title="Hint Usage">
      <div
        style={{
          padding: pad,
          maxWidth: 1280,
          margin: "0 auto",
          width: "100%",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: 20,
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span
                style={{
                  display: "grid",
                  placeItems: "center",
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  background: "var(--Ys)",
                  color: "var(--Yt)",
                  flex: "none",
                }}
              >
                <Icon n="lightbulb" s={18} />
              </span>
              <h1 style={{ margin: 0, fontSize: desk ? 24 : 20, fontWeight: 700, letterSpacing: "-.02em" }}>
                Hint Usage Monitoring
              </h1>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--fg3)" }}>
              Read-only audit of permanently unlocked hints and deducted participant points.
            </p>
          </div>
        </div>

        {/* Summary cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: desk ? "repeat(3, minmax(0, 1fr))" : "1fr",
            gap: 14,
          }}
        >
          <div
            style={{
              background: "var(--s1)",
              border: "1px solid var(--ln)",
              borderRadius: 14,
              padding: "16px 18px",
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div style={{ width: 42, height: 42, borderRadius: 10, background: "var(--s2)", display: "grid", placeItems: "center", color: "var(--Bt)", flex: "none" }}>
              <Icon n="lightbulb" s={20} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: "var(--fg3)", fontWeight: 500 }}>Total Hints Unlocked</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "var(--fg)", marginTop: 2 }}>
                {isLoading ? "…" : summary.totalUsages.toLocaleString()}
              </div>
            </div>
          </div>

          <div
            style={{
              background: "var(--s1)",
              border: "1px solid var(--ln)",
              borderRadius: 14,
              padding: "16px 18px",
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div style={{ width: 42, height: 42, borderRadius: 10, background: "var(--Ys)", display: "grid", placeItems: "center", color: "var(--Yt)", flex: "none" }}>
              <Icon n="trophy" s={20} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: "var(--fg3)", fontWeight: 500 }}>Permanent Points Deducted</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: summary.totalPointsDeducted > 0 ? "var(--Yt)" : "var(--fg)", marginTop: 2 }}>
                {isLoading ? "…" : formatDeductedPoints(summary.totalPointsDeducted)}
              </div>
            </div>
          </div>

          <div
            style={{
              background: "var(--s1)",
              border: "1px solid var(--ln)",
              borderRadius: 14,
              padding: "16px 18px",
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <div style={{ width: 42, height: 42, borderRadius: 10, background: "var(--s2)", display: "grid", placeItems: "center", color: "var(--Gt)", flex: "none" }}>
              <Icon n="users" s={20} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: "var(--fg3)", fontWeight: 500 }}>Unique Participants</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: "var(--fg)", marginTop: 2 }}>
                {isLoading ? "…" : summary.uniqueUsers.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div
          style={{
            padding: "14px 18px",
            borderRadius: 14,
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
              height: 38,
              borderRadius: 9,
              background: "var(--bg)",
              border: "1px solid var(--ln2)",
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "0 12px",
            }}
          >
            <Icon n="search" s={15} style={{ color: "var(--fg3)", flex: "none" }} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user or challenge…"
              aria-label="Search hint usages"
              style={{
                flex: 1,
                minWidth: 0,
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
              height: 38,
              borderRadius: 9,
              background: "var(--bg)",
              border: "1px solid var(--ln2)",
              color: "var(--fg)",
              padding: "0 12px",
              font: "400 13.5px var(--fu)",
              flex: "0 1 220px",
              minWidth: 160,
              cursor: "pointer",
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
            type={fromFocused || from ? "date" : "text"}
            lang="en"
            value={from}
            placeholder="From (YYYY-MM-DD)"
            onFocus={() => setFromFocused(true)}
            onBlur={() => setFromFocused(false)}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            aria-label="From date"
            style={{
              height: 38,
              width: 155,
              borderRadius: 9,
              background: "var(--bg)",
              border: "1px solid var(--ln2)",
              color: "var(--fg)",
              padding: "0 10px",
              font: "400 13px var(--fu)",
              boxSizing: "border-box",
            }}
          />

          <input
            type={toFocused || to ? "date" : "text"}
            lang="en"
            value={to}
            placeholder="To (YYYY-MM-DD)"
            onFocus={() => setToFocused(true)}
            onBlur={() => setToFocused(false)}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            aria-label="To date"
            style={{
              height: 38,
              width: 155,
              borderRadius: 9,
              background: "var(--bg)",
              border: "1px solid var(--ln2)",
              color: "var(--fg)",
              padding: "0 10px",
              font: "400 13px var(--fu)",
              boxSizing: "border-box",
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
                height: 38,
                padding: "0 12px",
                borderRadius: 9,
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
              height: 38,
              padding: "0 14px",
              borderRadius: 9,
              border: "1px solid var(--ln2)",
              background: "var(--bg)",
              color: "var(--fg)",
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
            borderRadius: 14,
            background: "var(--s1)",
            border: "1px solid var(--ln)",
            overflow: "hidden",
          }}
        >
          {isLoading ? (
            <div style={{ padding: "36px 24px", textAlign: "center", color: "var(--fg3)", fontSize: 13.5 }}>
              Loading hint usage records…
            </div>
          ) : isError ? (
            <div style={{ padding: "36px 24px", textAlign: "center", color: "var(--Rt)", fontSize: 13.5 }}>
              Failed to load hint usage records.
            </div>
          ) : rows.length === 0 ? (
            <div style={{ padding: "44px 24px", textAlign: "center", color: "var(--fg3)" }}>
              <Icon n="lightbulb" s={28} />
              <div style={{ marginTop: 10, fontWeight: 600, fontSize: 15, color: "var(--fg)" }}>
                No hint usage records yet
              </div>
              <p style={{ fontSize: 13, margin: "6px auto 0", maxWidth: 380 }}>
                {hasFilters
                  ? "No hint unlocks match your current search or date filters."
                  : "Hint unlocks and permanent point deductions will appear here once participants unlock hints."}
              </p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 740, borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr
                    style={{
                      textAlign: "left",
                      borderBottom: "1px solid var(--ln)",
                      background: "var(--s2)",
                      color: "var(--fg3)",
                      fontSize: 12,
                      textTransform: "uppercase",
                      letterSpacing: ".04em",
                    }}
                  >
                    <th style={{ padding: "12px 18px" }}>User</th>
                    <th style={{ padding: "12px 16px" }}>Challenge</th>
                    <th style={{ padding: "12px 16px", width: 100 }}>Hint</th>
                    <th style={{ padding: "12px 16px", width: 150 }}>Points Deducted</th>
                    <th style={{ padding: "12px 16px", width: 110 }}>Penalty</th>
                    <th style={{ padding: "12px 18px", width: 180 }}>Used At</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} style={{ borderBottom: "1px solid var(--ln)" }}>
                      <td style={{ padding: "13px 18px" }}>
                        <div style={{ fontWeight: 700, color: "var(--fg)" }}>{r.user?.full_name || r.user?.nick_name}</div>
                        <div style={{ fontSize: 12, color: "var(--fg3)" }}>
                          @{r.user?.nick_name} · {r.user?.email}
                        </div>
                      </td>
                      <td style={{ padding: "13px 16px" }}>
                        <div style={{ fontWeight: 600 }}>{r.challenge?.title || "—"}</div>
                        <div style={{ fontSize: 12, color: "var(--fg3)" }}>
                          {(r.challenge?.type || "").toUpperCase()} · {r.challenge?.points ?? 0} pts
                        </div>
                      </td>
                      <td style={{ padding: "13px 16px", fontFamily: "var(--fm)", fontWeight: 600 }}>
                        Hint #{r.hintIndex + 1}
                      </td>
                      <td style={{ padding: "13px 16px", fontFamily: "var(--fd)", fontWeight: 800, color: r.pointsDeducted > 0 ? "var(--Rt)" : "var(--fg2)" }}>
                        {formatDeductedPoints(r.pointsDeducted)}
                      </td>
                      <td style={{ padding: "13px 16px" }}>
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
                      <td style={{ padding: "13px 18px", color: "var(--fg2)", whiteSpace: "nowrap" }}>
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
                padding: "12px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "var(--s2)",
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
                    height: 32,
                    padding: "0 12px",
                    borderRadius: 8,
                    border: "1px solid var(--ln2)",
                    background: "var(--s1)",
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
                    height: 32,
                    padding: "0 12px",
                    borderRadius: 8,
                    border: "1px solid var(--ln2)",
                    background: "var(--s1)",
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
