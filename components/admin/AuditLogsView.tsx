"use client";

import { useState } from "react";
import { useAuth } from "@/app/AuthContext";
import Icon from "@/components/ui/Icon";
import { useAuditLogs } from "@/lib/useData";
import type { AuditLogEntry } from "@/lib/api";
import useIsDesktop from "@/lib/useIsDesktop";

export default function AuditLogsView() {
  const desk = useIsDesktop();
  const { user } = useAuth();
  const isManager = user?.role?.toUpperCase() === "MANAGER";

  const [username, setUsername] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [actorRole, setActorRole] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [fromFocused, setFromFocused] = useState(false);
  const [toFocused, setToFocused] = useState(false);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<AuditLogEntry | null>(null);

  const { data, isLoading, isError, refetch } = useAuditLogs(
    {
      page,
      limit: 25,
      username: username.trim() || undefined,
      action: action || undefined,
      entityType: entityType || undefined,
      actorRole: actorRole || undefined,
      from: from || undefined,
      to: to || undefined,
    },
    isManager,
  );

  const pad = desk ? "28px 36px" : "16px";

  if (!isManager) {
    return (
      <div style={{ padding: pad, maxWidth: 1280, margin: "0 auto", width: "100%", boxSizing: "border-box" }}>
        <div style={{ padding: 48, borderRadius: 16, background: "var(--s1)", border: "1px solid var(--ln)", textAlign: "center" }}>
          <Icon n="shield" s={32} style={{ color: "var(--Rt)" }} />
          <h2 style={{ margin: "12px 0 6px" }}>Manager Access Required</h2>
          <p style={{ margin: 0, color: "var(--fg3)" }}>Only the platform MANAGER can view private audit logs.</p>
        </div>
      </div>
    );
  }

  const logs = data?.data ?? [];
  const totalPages = data?.pagination?.totalPages ?? 1;
  const total = data?.pagination?.total ?? logs.length;

  return (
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
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span
            style={{
              display: "grid",
              placeItems: "center",
              width: 36,
              height: 36,
              borderRadius: 10,
              background: "var(--Rs)",
              color: "var(--Rt)",
              flex: "none",
            }}
          >
            <Icon n="shield-check" s={18} />
          </span>
          <h1 style={{ margin: 0, fontSize: desk ? 24 : 20, fontWeight: 700, letterSpacing: "-.02em" }}>
            Private Audit Logs
          </h1>
          <span style={{ fontSize: 11, fontWeight: 800, padding: "3px 8px", borderRadius: 6, background: "var(--Rs)", color: "var(--Rt)" }}>
            MANAGER ONLY · APPEND-ONLY
          </span>
        </div>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--fg3)" }}>
          Immutable record of administrative, security, points, challenge, and resource activity ({total.toLocaleString()} events).
        </p>
      </div>

      {/* Filters */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: desk ? "minmax(200px, 1.4fr) repeat(4, minmax(140px, 1fr))" : "1fr",
          gap: 10,
          padding: "14px 18px",
          borderRadius: 14,
          background: "var(--s1)",
          border: "1px solid var(--ln)",
        }}
      >
        <input
          value={username}
          onChange={(e) => { setUsername(e.target.value); setPage(1); }}
          placeholder="Search actor username…"
          aria-label="Search actor username"
          style={{ height: 38, padding: "0 12px", borderRadius: 9, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13.5, boxSizing: "border-box" }}
        />
        <select value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }} aria-label="Filter by entity" style={{ height: 38, padding: "0 10px", borderRadius: 9, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13.5 }}>
          <option value="">All Entities</option>
          <option value="User">User</option>
          <option value="Challenge">Challenge</option>
          <option value="Submission">Submission</option>
          <option value="HintUsage">HintUsage</option>
          <option value="GlobalResource">GlobalResource</option>
          <option value="Auth">Auth</option>
        </select>
        <select value={actorRole} onChange={(e) => { setActorRole(e.target.value); setPage(1); }} aria-label="Filter by role" style={{ height: 38, padding: "0 10px", borderRadius: 9, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13.5 }}>
          <option value="">All Roles</option>
          <option value="MANAGER">MANAGER</option>
          <option value="admin">admin</option>
          <option value="PARTICIPANT">PARTICIPANT</option>
          <option value="SYSTEM">SYSTEM</option>
        </select>
        <input
          type={fromFocused || from ? "date" : "text"}
          lang="en"
          value={from}
          placeholder="From (YYYY-MM-DD)"
          onFocus={() => setFromFocused(true)}
          onBlur={() => setFromFocused(false)}
          onChange={(e) => { setFrom(e.target.value); setPage(1); }}
          aria-label="From date"
          style={{ height: 38, padding: "0 10px", borderRadius: 9, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13, boxSizing: "border-box" }}
        />
        <input
          type={toFocused || to ? "date" : "text"}
          lang="en"
          value={to}
          placeholder="To (YYYY-MM-DD)"
          onFocus={() => setToFocused(true)}
          onBlur={() => setToFocused(false)}
          onChange={(e) => { setTo(e.target.value); setPage(1); }}
          aria-label="To date"
          style={{ height: 38, padding: "0 10px", borderRadius: 9, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13, boxSizing: "border-box" }}
        />
      </div>

      {/* Logs Table */}
      <div style={{ borderRadius: 14, background: "var(--s1)", border: "1px solid var(--ln)", overflow: "hidden" }}>
        {isLoading ? (
          <div style={{ padding: "36px 24px", textAlign: "center", color: "var(--fg3)", fontSize: 13.5 }}>Loading audit logs…</div>
        ) : isError ? (
          <div style={{ padding: "36px 24px", textAlign: "center", color: "var(--Rt)", fontSize: 13.5 }}>
            Failed to load audit logs. <button onClick={() => void refetch()}>Retry</button>
          </div>
        ) : logs.length === 0 ? (
          <div style={{ padding: "44px 24px", textAlign: "center", color: "var(--fg3)" }}>
            <Icon n="shield-check" s={28} />
            <div style={{ marginTop: 10, fontWeight: 600, fontSize: 15, color: "var(--fg)" }}>No audit events match your filters</div>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 860, borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "var(--s2)", borderBottom: "1px solid var(--ln)", textAlign: "left", fontSize: 12, color: "var(--fg3)", textTransform: "uppercase", letterSpacing: ".04em" }}>
                  <th style={{ padding: "12px 16px", width: 165 }}>Timestamp</th>
                  <th style={{ padding: "12px 14px", width: 140 }}>Actor</th>
                  <th style={{ padding: "12px 14px", width: 190 }}>Action</th>
                  <th style={{ padding: "12px 14px", width: 100 }}>Entity</th>
                  <th style={{ padding: "12px 14px", minWidth: 240 }}>Description</th>
                  <th style={{ padding: "12px 16px", width: 96, textAlign: "right" }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: "1px solid var(--ln)" }}>
                    <td style={{ padding: "12px 16px", whiteSpace: "nowrap", fontFamily: "var(--fm)", fontSize: 12, color: "var(--fg3)" }}>
                      {new Date(log.createdAt).toLocaleString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <b>{log.actorUsername}</b>
                      <div style={{ fontSize: 11, color: "var(--fg3)" }}>{log.actorRole}</div>
                    </td>
                    <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>
                      <span style={{ fontFamily: "var(--fm)", fontSize: 11.5, padding: "3px 7px", borderRadius: 6, background: "var(--s2)", fontWeight: 700 }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px", whiteSpace: "nowrap" }}>{log.entityType}</td>
                    <td style={{ padding: "12px 14px", maxWidth: 420, lineHeight: 1.45, wordBreak: "break-word" }}>{log.description}</td>
                    <td style={{ padding: "12px 16px", textAlign: "right", whiteSpace: "nowrap" }}>
                      <button
                        onClick={() => setSelected(log)}
                        style={{ height: 32, padding: "0 12px", borderRadius: 8, border: "1px solid var(--ln2)", background: "transparent", color: "var(--fg)", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", background: "var(--s2)", borderTop: "1px solid var(--ln)", fontSize: 13 }}>
            <span>Page {page} of {totalPages}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} style={{ height: 30, padding: "0 10px", borderRadius: 6, border: "1px solid var(--ln2)", background: "var(--s1)", color: "var(--fg)" }}>Prev</button>
              <button disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} style={{ height: 30, padding: "0 10px", borderRadius: 6, border: "1px solid var(--ln2)", background: "var(--s1)", color: "var(--fg)" }}>Next</button>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <div onClick={() => setSelected(null)} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(5,4,10,0.65)", display: "grid", placeItems: "center", padding: 20 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ width: "min(620px, 100%)", maxHeight: "85vh", overflowY: "auto", background: "var(--s1)", border: "1px solid var(--ln2)", borderRadius: 16, padding: 22, display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 style={{ margin: 0, fontSize: 17 }}>{selected.action}</h3>
              <button onClick={() => setSelected(null)} style={{ border: 0, background: "transparent", color: "var(--fg)", cursor: "pointer", fontSize: 18 }}>×</button>
            </div>
            <div style={{ fontSize: 13, color: "var(--fg2)" }}>{selected.description}</div>
            <div style={{ fontSize: 12, fontFamily: "var(--fm)", color: "var(--fg3)" }}>
              Actor: {selected.actorUsername} ({selected.actorRole}) · Entity: {selected.entityType} ({selected.entityId || "n/a"}) · IP: {selected.ipAddress || "n/a"}
            </div>
            {selected.previousValues && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--Rt)", marginBottom: 4 }}>PREVIOUS VALUES</div>
                <pre style={{ margin: 0, padding: 10, borderRadius: 8, background: "var(--bg)", fontSize: 12, overflowX: "auto" }}>
                  {JSON.stringify(selected.previousValues, null, 2)}
                </pre>
              </div>
            )}
            {selected.newValues && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--Gt)", marginBottom: 4 }}>NEW VALUES</div>
                <pre style={{ margin: 0, padding: 10, borderRadius: 8, background: "var(--bg)", fontSize: 12, overflowX: "auto" }}>
                  {JSON.stringify(selected.newValues, null, 2)}
                </pre>
              </div>
            )}
            {selected.metadata && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--fg3)", marginBottom: 4 }}>METADATA</div>
                <pre style={{ margin: 0, padding: 10, borderRadius: 8, background: "var(--bg)", fontSize: 12, overflowX: "auto" }}>
                  {JSON.stringify(selected.metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
