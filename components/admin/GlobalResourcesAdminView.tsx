"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import Icon from "@/components/ui/Icon";
import { showToast } from "@/components/ui/toast";
import {
  createGlobalResource,
  deleteGlobalResource,
  publishGlobalResource,
  updateGlobalResource,
  type GlobalResource,
} from "@/lib/api";
import { useAdminGlobalResources } from "@/lib/useData";
import { isSafeUrl } from "@/lib/url";

export default function GlobalResourcesAdminView() {
  const qc = useQueryClient();
  const { data: items, isLoading, isError, refetch } = useAdminGlobalResources();
  const [q, setQ] = useState("");
  const [catFilter, setCatFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<GlobalResource | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (items ?? []).filter((r) => {
      const matchCat = catFilter === "all" || r.category === catFilter;
      const matchTerm =
        !term ||
        [r.title, r.description, r.category, r.resourceType, ...(r.tags || [])]
          .join(" ")
          .toLowerCase()
          .includes(term);
      return matchCat && matchTerm;
    });
  }, [items, q, catFilter]);

  async function togglePublish(r: GlobalResource) {
    setBusyId(r.id);
    try {
      await publishGlobalResource(r.id, !r.isPublished);
      void qc.invalidateQueries({ queryKey: ["admin-global-resources"] });
      void qc.invalidateQueries({ queryKey: ["global-resources"] });
      showToast({
        icon: "circle-check",
        bg: "var(--Gs)",
        fg: "var(--Gt)",
        title: !r.isPublished ? "Resource published" : "Resource unpublished",
        msg: `"${r.title}" updated.`,
      });
    } catch {
      showToast({ icon: "circle-alert", bg: "var(--Rs)", fg: "var(--Rt)", title: "Update failed", msg: "Could not change publish status." });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(r: GlobalResource) {
    if (!window.confirm(`Delete global resource "${r.title}"?`)) return;
    setBusyId(r.id);
    try {
      await deleteGlobalResource(r.id);
      void qc.invalidateQueries({ queryKey: ["admin-global-resources"] });
      void qc.invalidateQueries({ queryKey: ["global-resources"] });
      showToast({ icon: "check", bg: "var(--Gs)", fg: "var(--Gt)", title: "Resource deleted", msg: `"${r.title}" removed.` });
    } catch {
      showToast({ icon: "circle-alert", bg: "var(--Rs)", fg: "var(--Rt)", title: "Delete failed", msg: "Could not delete resource." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Global Learning Resources</h2>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--fg3)" }}>
            Manage the platform-wide learning library (separate from challenge-specific resources).
          </p>
        </div>
        <button
          onClick={() => {
            setEditItem(null);
            setModalOpen(true);
          }}
          style={{
            height: 40,
            padding: "0 16px",
            borderRadius: 10,
            border: 0,
            background: "var(--B)",
            color: "#fff",
            font: "700 13.5px var(--fu)",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            cursor: "pointer",
          }}
        >
          <Icon n="plus" s={16} />
          Add Resource
        </button>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search resources..."
          style={{ flex: "1 1 240px", height: 38, padding: "0 12px", borderRadius: 9, border: "1px solid var(--ln2)", background: "var(--s1)", color: "var(--fg)", fontSize: 13.5 }}
        />
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          style={{ height: 38, padding: "0 12px", borderRadius: 9, border: "1px solid var(--ln2)", background: "var(--s1)", color: "var(--fg)", fontSize: 13.5 }}
        >
          <option value="all">All Categories</option>
          <option value="web-dev">Web Development</option>
          <option value="cybersecurity">Cybersecurity</option>
          <option value="ai-ml">AI & ML</option>
          <option value="problem-solving">Problem Solving</option>
          <option value="ui-ux">UI/UX Design</option>
          <option value="devops">DevOps</option>
        </select>
      </div>

      <div style={{ borderRadius: 16, background: "var(--s1)", border: "1px solid var(--ln)", overflow: "hidden" }}>
        {isLoading ? (
          <div style={{ padding: 24, color: "var(--fg3)" }}>Loading global resources…</div>
        ) : isError ? (
          <div style={{ padding: 24, color: "var(--Rt)" }}>
            Failed to load resources. <button onClick={() => void refetch()}>Retry</button>
          </div>
        ) : list.length === 0 ? (
          <div style={{ padding: 32, textAlign: "center", color: "var(--fg3)" }}>No global resources match your filters.</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--bg2)", borderBottom: "1px solid var(--ln)", textAlign: "left", fontSize: 11.5, color: "var(--fg3)" }}>
                  <th style={{ padding: "12px 16px" }}>TITLE</th>
                  <th style={{ padding: "12px 16px" }}>CATEGORY / TYPE</th>
                  <th style={{ padding: "12px 16px" }}>LANG / LEVEL</th>
                  <th style={{ padding: "12px 16px" }}>STATUS</th>
                  <th style={{ padding: "12px 16px", textAlign: "right" }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} style={{ borderBottom: "1px solid var(--ln)" }}>
                    <td style={{ padding: "12px 16px", maxWidth: 320 }}>
                      <div style={{ fontWeight: 700 }}>{r.title}</div>
                      {isSafeUrl(r.url) && (
                        <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: "var(--Bt)", fontFamily: "var(--fm)" }}>
                          {r.url}
                        </a>
                      )}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{ fontWeight: 600 }}>{r.category}</span>
                      <div style={{ fontSize: 12, color: "var(--fg3)" }}>{r.resourceType}</div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      {r.language.toUpperCase()} · {r.difficulty}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <button
                        disabled={busyId === r.id}
                        onClick={() => void togglePublish(r)}
                        style={{
                          height: 26,
                          padding: "0 10px",
                          borderRadius: 7,
                          border: 0,
                          background: r.isPublished ? "var(--Gs)" : "var(--s2)",
                          color: r.isPublished ? "var(--Gt)" : "var(--fg3)",
                          fontWeight: 700,
                          fontSize: 12,
                          cursor: "pointer",
                        }}
                      >
                        {r.isPublished ? "Published" : "Draft"}
                      </button>
                    </td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 6 }}>
                        <button
                          onClick={() => {
                            setEditItem(r);
                            setModalOpen(true);
                          }}
                          style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid var(--ln2)", background: "transparent", color: "var(--fg)", cursor: "pointer" }}
                          title="Edit"
                        >
                          <Icon n="pencil" s={14} />
                        </button>
                        <button
                          disabled={busyId === r.id}
                          onClick={() => void handleDelete(r)}
                          style={{ width: 32, height: 32, borderRadius: 8, border: "1px solid var(--ln2)", background: "transparent", color: "var(--Rt)", cursor: "pointer" }}
                          title="Delete"
                        >
                          <Icon n="ban" s={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <GlobalResourceModal
          initial={editItem}
          onClose={() => setModalOpen(false)}
          onSaved={() => {
            setModalOpen(false);
            void qc.invalidateQueries({ queryKey: ["admin-global-resources"] });
            void qc.invalidateQueries({ queryKey: ["global-resources"] });
          }}
        />
      )}
    </div>
  );
}

function GlobalResourceModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: GlobalResource | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [url, setUrl] = useState(initial?.url || "");
  const [category, setCategory] = useState(initial?.category || "web-dev");
  const [resourceType, setResourceType] = useState(initial?.resourceType || "documentation");
  const [difficulty, setDifficulty] = useState(initial?.difficulty || "beginner");
  const [language, setLanguage] = useState(initial?.language || "en");
  const [hours, setHours] = useState(initial?.hours || "");
  const [tagsRaw, setTagsRaw] = useState((initial?.tags || []).join(", "));
  const [free, setFree] = useState(initial?.free ?? true);
  const [isPublished, setIsPublished] = useState(initial?.isPublished ?? true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        url: url.trim(),
        category,
        resourceType,
        difficulty,
        language,
        hours: hours.trim() || "—",
        tags: tagsRaw.split(",").map((t) => t.trim()).filter(Boolean),
        free,
        isPublished,
      };
      if (initial) {
        await updateGlobalResource(initial.id, payload);
        showToast({ icon: "circle-check", bg: "var(--Gs)", fg: "var(--Gt)", title: "Resource updated", msg: payload.title });
      } else {
        await createGlobalResource(payload);
        showToast({ icon: "circle-check", bg: "var(--Gs)", fg: "var(--Gt)", title: "Resource created", msg: payload.title });
      }
      onSaved();
    } catch (error: any) {
      const msg = error?.response?.data?.message || "Failed to save resource";
      setErr(Array.isArray(msg) ? msg.join(", ") : String(msg));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div onClick={() => !busy && onClose()} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(5,4,10,0.65)", display: "grid", placeItems: "center", padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "min(540px, 100%)", maxHeight: "90vh", overflowY: "auto", background: "var(--s1)", border: "1px solid var(--ln2)", borderRadius: 16, padding: 22 }}>
        <h3 style={{ margin: "0 0 14px", fontSize: 18, fontWeight: 700 }}>{initial ? "Edit Global Resource" : "New Global Resource"}</h3>
        {err && <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: "var(--Rs)", color: "var(--Rt)", fontSize: 13 }}>{err}</div>}
        <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <input required placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} style={{ height: 38, padding: "0 12px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)" }} />
          <input required type="url" placeholder="https://..." value={url} onChange={(e) => setUrl(e.target.value)} style={{ height: 38, padding: "0 12px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)" }} />
          <textarea required rows={3} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} style={{ padding: 10, borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)" }} />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ height: 38, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)" }}>
              <option value="web-dev">Web Development</option>
              <option value="cybersecurity">Cybersecurity</option>
              <option value="ai-ml">AI & ML</option>
              <option value="problem-solving">Problem Solving</option>
              <option value="ui-ux">UI/UX Design</option>
              <option value="devops">DevOps</option>
              <option value="linux">Linux</option>
              <option value="other">Other</option>
            </select>
            <select value={resourceType} onChange={(e) => setResourceType(e.target.value)} style={{ height: 38, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)" }}>
              <option value="documentation">Documentation</option>
              <option value="tutorial">Tutorial</option>
              <option value="course">Course</option>
              <option value="video">Video</option>
              <option value="article">Article</option>
              <option value="github">GitHub Repo</option>
              <option value="tool">Tool</option>
              <option value="book">Book</option>
              <option value="project">Project</option>
            </select>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} style={{ height: 38, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)" }}>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <select value={language} onChange={(e) => setLanguage(e.target.value)} style={{ height: 38, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)" }}>
              <option value="en">English</option>
              <option value="ar">Arabic</option>
              <option value="fr">French</option>
            </select>
            <input placeholder="Hours (e.g. 10h)" value={hours} onChange={(e) => setHours(e.target.value)} style={{ height: 38, padding: "0 10px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)" }} />
          </div>
          <input placeholder="Tags (comma-separated)" value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} style={{ height: 38, padding: "0 12px", borderRadius: 8, border: "1px solid var(--ln2)", background: "var(--bg)", color: "var(--fg)" }} />
          <div style={{ display: "flex", gap: 18 }}>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={free} onChange={(e) => setFree(e.target.checked)} /> Free
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} /> Published
            </label>
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
            <button type="button" onClick={onClose} style={{ height: 36, padding: "0 14px", borderRadius: 8, border: "1px solid var(--ln2)", background: "transparent", color: "var(--fg)" }}>Cancel</button>
            <button type="submit" disabled={busy} style={{ height: 36, padding: "0 16px", borderRadius: 8, border: 0, background: "var(--B)", color: "#fff", fontWeight: 700 }}>{busy ? "Saving…" : "Save"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
