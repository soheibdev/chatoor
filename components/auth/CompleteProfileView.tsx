"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "@/components/ui/Icon";
import { useAuth } from "@/app/AuthContext";
import { fetchPendingGoogleProfile, handleApiError } from "@/lib/api";
import { hue, initials } from "@/lib/game";
import { AvatarPicker } from "./AvatarPicker";
import { useTurnstile } from "./useTurnstile";

const COLS = ["var(--B)", "var(--R)", "var(--Y)", "var(--G)"];

export default function CompleteProfileView() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") || "/challenges";
  const { user, completeGoogleProfile } = useAuth();
  const { executeTurnstile, TurnstileContainer } = useTurnstile();

  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [googleEmail, setGoogleEmail] = useState("");
  const [googleFullName, setGoogleFullName] = useState<string | null>(null);
  const [googleAvatarUrl, setGoogleAvatarUrl] = useState<string | null>(null);
  const [missingFields, setMissingFields] = useState<string[]>([]);

  const [nickName, setNickName] = useState("");
  const [fullNameInput, setFullNameInput] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      router.replace(callbackUrl);
    }
  }, [user, callbackUrl, router]);

  useEffect(() => {
    let active = true;
    fetchPendingGoogleProfile()
      .then((profile) => {
        if (!active) return;
        setGoogleEmail(profile.email);
        setGoogleFullName(profile.fullName);
        setGoogleAvatarUrl(profile.avatarUrl);
        setMissingFields(profile.missingFields);
        setLoadingProfile(false);
      })
      .catch((error) => {
        if (!active) return;
        const status = (error as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
          setLoadError("Profile completion endpoint is unavailable on the server. Please contact support or try again later.");
        } else if (status && status >= 500) {
          setLoadError("Server error while loading your Google profile. Please try again in a moment.");
        } else {
          setLoadError("Your Google sign-in session expired or is missing. Please sign in again.");
        }
        setLoadingProfile(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const needsFullName = missingFields.includes("full_name");
  const previewNick = nickName.trim() || "your_nickname";
  const hk = hue(previewNick);
  const ini = initials(previewNick);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    const trimmedNick = nickName.trim();
    if (!/^[a-zA-Z0-9._-]{3,20}$/.test(trimmedNick)) {
      setErr("Nickname must be 3–20 characters using letters, numbers, dots, dashes, or underscores.");
      return;
    }

    if (needsFullName && !fullNameInput.trim()) {
      setErr("Full name is required.");
      return;
    }

    setBusy(true);
    setErr(null);
    try {
      const turnstileToken = await executeTurnstile("google_complete");
      await completeGoogleProfile({
        nick_name: trimmedNick,
        ...(needsFullName ? { full_name: fullNameInput.trim() } : {}),
        avatar: avatarFile,
        turnstileToken,
      });
      router.replace(callbackUrl);
    } catch (error) {
      const axiosErr = error as { response?: { data?: { message?: string } }; message?: string };
      const mapped = handleApiError(error);
      setErr(axiosErr?.response?.data?.message || (error instanceof Error ? error.message : mapped.m));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ maxWidth: 540, margin: "0 auto", padding: "36px 16px 64px", boxSizing: "border-box" }}>
      <div
        style={{
          borderRadius: 28,
          background: "var(--s1)",
          border: "1px solid var(--ln2)",
          boxShadow: "var(--sh)",
          overflow: "hidden",
        }}
      >
        <div aria-hidden="true" style={{ display: "flex", height: 4 }}>
          {COLS.map((c) => (
            <span key={c} style={{ flex: 1, background: c }} />
          ))}
        </div>

        <div style={{ padding: 28, display: "flex", flexDirection: "column", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span
              style={{
                flex: "none",
                width: 58,
                height: 84,
                borderRadius: 14,
                background: "#fff",
                display: "grid",
                placeItems: "center",
              }}
            >
              <Image src="/assets/gdgc-logo.png" alt="GDGC Univ. Batna 2" width={600} height={917} style={{ height: 68, width: "auto" }} />
            </span>
            <div>
              <h1 style={{ margin: 0, fontFamily: "var(--fd)", fontWeight: 800, fontSize: 24 }}>
                Complete your profile
              </h1>
              <div style={{ fontSize: 14, color: "var(--fg2)", marginTop: 4 }}>
                One last step to enter the GDGC Batna arena.
              </div>
            </div>
          </div>

          {loadingProfile ? (
            <div style={{ padding: "24px 0", textAlign: "center", color: "var(--fg2)", fontSize: 14 }}>
              Loading your Google profile…
            </div>
          ) : loadError ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div
                role="alert"
                style={{
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: "var(--Rs)",
                  color: "var(--Rt)",
                  fontSize: 14,
                }}
              >
                {loadError}
              </div>
              <button
                type="button"
                onClick={() => router.replace("/login")}
                className="ym-press"
                style={{
                  height: 48,
                  border: 0,
                  borderRadius: 12,
                  background: "var(--btn)",
                  boxShadow: "0 3px 0 var(--btnd)",
                  color: "#fff",
                  font: "700 15px var(--fu)",
                  cursor: "pointer",
                }}
              >
                Back to login
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Already retrieved from Google */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: "var(--bg)",
                  border: "1px solid var(--ln)",
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 12,
                    overflow: "hidden",
                    flex: "none",
                    display: "grid",
                    placeItems: "center",
                    fontWeight: 700,
                    background: `var(--${hk}s)`,
                    color: `var(--${hk}t)`,
                  }}
                >
                  {avatarPreviewUrl || googleAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarPreviewUrl || googleAvatarUrl!}
                      alt="Profile avatar"
                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    />
                  ) : (
                    ini
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  {googleFullName && (
                    <div style={{ fontWeight: 700, fontSize: 14.5, color: "var(--fg)" }}>{googleFullName}</div>
                  )}
                  <div style={{ fontSize: 13, color: "var(--fg2)", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {googleEmail}
                  </div>
                </div>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 800,
                    padding: "3px 7px",
                    borderRadius: 6,
                    background: "var(--Gs)",
                    color: "var(--Gt)",
                  }}
                >
                  GOOGLE
                </span>
              </div>

              {err && (
                <div
                  role="alert"
                  style={{
                    padding: "10px 12px",
                    borderRadius: 12,
                    background: "var(--Rs)",
                    color: "var(--Rt)",
                    fontSize: 13.5,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <Icon n="circle-alert" s={16} />
                  <span>{err}</span>
                </div>
              )}

              {needsFullName && (
                <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 600 }}>
                  <span>
                    Full name <span style={{ color: "var(--Rt)" }}>*</span>
                  </span>
                  <input
                    type="text"
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    placeholder="Yacine Benali"
                    autoComplete="name"
                    disabled={busy}
                    style={{
                      height: 48,
                      padding: "0 14px",
                      borderRadius: 12,
                      border: "1px solid var(--ln2)",
                      background: "var(--bg)",
                      color: "var(--fg)",
                      fontSize: 15,
                    }}
                  />
                </label>
              )}

              <label style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 14, fontWeight: 600 }}>
                <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  Nickname <span style={{ color: "var(--Rt)" }}>*</span>
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      padding: "2px 7px",
                      borderRadius: 6,
                      background: "var(--Gs)",
                      color: "var(--Gt)",
                    }}
                  >
                    PUBLIC
                  </span>
                </span>
                <input
                  type="text"
                  value={nickName}
                  onChange={(e) => setNickName(e.target.value)}
                  placeholder="yacine_dev"
                  disabled={busy}
                  style={{
                    height: 48,
                    padding: "0 14px",
                    borderRadius: 12,
                    border: "1px solid var(--ln2)",
                    background: "var(--bg)",
                    color: "var(--fg)",
                    fontSize: 15,
                  }}
                />
                <span style={{ fontSize: 12, fontWeight: 400, color: "var(--fg3)" }}>
                  This is how you appear on the leaderboard (3–20 letters, numbers, dots, dashes, or underscores).
                </span>
              </label>

              <AvatarPicker
                file={avatarFile}
                previewUrl={avatarPreviewUrl || googleAvatarUrl}
                fallbackInitials={ini}
                fallbackBg={`var(--${hk}s)`}
                fallbackFg={`var(--${hk}t)`}
                disabled={busy}
                onChange={(file, url) => {
                  setAvatarFile(file);
                  setAvatarPreviewUrl(url);
                }}
              />

              <TurnstileContainer />

              <button
                type="submit"
                disabled={busy}
                className="ym-press"
                style={{
                  marginTop: 4,
                  height: 52,
                  border: 0,
                  borderRadius: 14,
                  background: "var(--btn)",
                  boxShadow: "0 4px 0 var(--btnd)",
                  color: "#fff",
                  font: "700 16px var(--fu)",
                  cursor: busy ? "not-allowed" : "pointer",
                  opacity: busy ? 0.85 : 1,
                }}
              >
                {busy ? "Finishing setup…" : "Complete registration"}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
