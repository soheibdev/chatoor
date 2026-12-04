"use client";

import { useState } from "react";
import { useAuth } from "@/app/AuthContext";
import Icon from "@/components/ui/Icon";
import { useAuditLogs } from "@/lib/useData";
import type { AuditLogEntry } from "@/lib/api";

export default function AuditLogsView() {
  const { user } = useAuth();
  const isManager = user?.role?.toUpperCase() === "MANAGER";

  const [username, setUsername] = useState("");
  const [action, setAction] = useState("");
  const [entityType, setEntityType] = useState("");
  const [actorRole, setActorRole] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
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

  if (!isManager) {
    return (
      <div style={{ padding: 48, borderRadius: 16, background: "var(--s1)", border: "1px solid var(--ln)", textAlign: "center" }}>
        <Icon n="shield" s={32} style={{ color: "var(--Rt)" }} />
        <h2 style={{ margin: "12px 0 6px" }}>Manager Access Required</h2>
        <p style={{ margin: 0, color: "var(--fg3)" }}>Only the platform MANAGER can view private audit logs.</p>
      </div>
    );
  }

  const logs = data?.data ?? [];
  const totalPages = data?.pagination?.totalPages ?? 1;
  const total = data?.pagination?.total ?? logs.length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Private Audit Logs</h2>
          <span style={{ fontSize: 11, fontWeight: 800, padding: "3px 8px", borderRadius: 6, background: "var(--Rs)", color: "var(--Rt)" }}>
            MANAGER ONLY · APPEND-ONLY
          </span>
        </div>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--fg3)" }}>
          Immutable record of administrative, security, points, challenge, and resource activity ({total} events).
        </p>
      </div>

      {/* Filters */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 10, padding: 14, borderRadius: 14, background: "var(--s1)", border: "1px solid var(--ln)" }}>
        <input
          value={username}
          onChange={(e) => { setUsername(e.target.value); setPage(1); }}
          placeholder="Search actor username…"
          style={{ height: 36, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13 }}
        />
        <select value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }} style={{ height: 36, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13 }}>
          <option value="">All Entities</option>
          <option value="User">User</option>
          <option value="Challenge">Challenge</option>
          <option value="Submission">Submission</option>
          <option value="GlobalResource">GlobalResource</option>
          <option value="Auth">Auth</option>
        </select>
        <select value={actorRole} onChange={(e) => { setActorRole(e.target.value); setPage(1); }} style={{ height: 36, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13 }}>
          <option value="">All Roles</option>
          <option value="MANAGER">MANAGER</option>
          <option value="admin">admin</option>
          <option value="PARTICIPANT">PARTICIPANT</option>
          <option value="SYSTEM">SYSTEM</option>
        </select>
        <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} style={{ height: 36, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13 }} />
        <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} style={{ height: 36, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)", fontSize: 13 }} />
      </div>

      {/* Logs Table */}
      <div style={{ borderRadius: 16, background: "var(--s1)", border: "1px solid var(--ln)", overflow: "hidden" }}>
        {isLoading ? (
          <div style={{ padding: 24, color: "var(--fg3)" }}>Loading audit logs…</div>
        ) : isError ? (
          <div style={{ padding: 24, color: "var(--Rt)" }}>
            Failed to load audit logs. <button onClick={() => void refetch()}>Retry</button>
          </div>
        ) : logs.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center", color: "var(--fg3)" }}>No audit events match your filters.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "var(--bg2)", borderBottom: "1px solid var(--ln)", textAlign: "left", fontSize: 11, color: "var(--fg3)" }}>
                  <th style={{ padding: "11px 14px" }}>TIMESTAMP</th>
                  <th style={{ padding: "11px 14px" }}>ACTOR</th>
                  <th style={{ padding: "11px 14px" }}>ACTION</th>
                  <th style={{ padding: "11px 14px" }}>ENTITY</th>
                  <th style={{ padding: "11px 14px" }}>DESCRIPTION</th>
                  <th style={{ padding: "11px 14px", textAlign: "right" }}>DETAILS</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} style={{ borderBottom: "1px solid var(--ln)" }}>
                    <td style={{ padding: "11px 14px", whiteSpace: "nowrap", fontFamily: "var(--fm)", fontSize: 12, color: "var(--fg3)" }}>
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      <b>{log.actorUsername}</b>
                      <div style={{ fontSize: 11, color: "var(--fg3)" }}>{log.actorRole}</div>
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      <span style={{ fontFamily: "var(--fm)", fontSize: 11.5, padding: "3px 7px", borderRadius: 6, background: "var(--s2)", fontWeight: 700 }}>
                        {log.action}
                      </span>
                    </td>
                    <td style={{ padding: "11px 14px" }}>{log.entityType}</td>
                    <td style={{ padding: "11px 14px", maxWidth: 360 }}>{log.description}</td>
                    <td style={{ padding: "11px 14px", textAlign: "right" }}>
                      <button
                        onClick={() => setSelected(log)}
                        style={{ height: 30, padding: "0 10px", borderRadius: 7, border: "1px solid var(--ln2)", background: "transparent", color: "var(--fg)", fontSize: 12, cursor: "pointer" }}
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
