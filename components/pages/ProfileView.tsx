"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import RequireAuth from "@/components/layout/RequireAuth";
import Icon from "@/components/ui/Icon";
import { Stripe } from "@/components/layout/Navbar";
import { showToast } from "@/components/ui/toast";
import { useAuth } from "@/app/AuthContext";
import * as API from "@/lib/api";
import { hue, initials, tierFor } from "@/lib/game";
import useIsDesktop from "@/lib/useIsDesktop";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;
const USERNAME_REGEX = /^[a-zA-Z0-9._-]{3,20}$/;
const PASSWORD_POLICY_REGEX = /((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/;

function getApiErrorMessage(err: unknown, fallback: string): string {
  const anyErr = err as any;
  const msg = anyErr?.response?.data?.message;
  if (Array.isArray(msg)) return msg.join(" ");
  if (typeof msg === "string" && msg.trim()) return msg;
  if (typeof anyErr?.message === "string" && anyErr.message.trim()) return anyErr.message;
  return fallback;
}

function formatDate(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return "—";
  }
}

export default function ProfileView() {
  return (
    <RequireAuth gate="/profile">
      <ProfileContent />
    </RequireAuth>
  );
}

function ProfileContent() {
  const desk = useIsDesktop();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, setUser } = useAuth();

  const [profile, setProfile] = useState<API.UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Profile info form
  const [fullName, setFullName] = useState("");
  const [nickName, setNickName] = useState("");
  const [savingInfo, setSavingInfo] = useState(false);
  const [infoError, setInfoError] = useState<string | null>(null);
  const [infoSuccess, setInfoSuccess] = useState<string | null>(null);

  // Avatar form
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    API.fetchMyProfile()
      .then((data) => {
        if (!active) return;
        setProfile(data);
        setFullName(data.full_name || "");
        setNickName(data.nick_name || "");
      })
      .catch((err) => {
        if (!active) return;
        if ((err as any)?.response?.status === 401) {
          router.replace(`/login?callbackUrl=${encodeURIComponent("/profile")}`);
          return;
        }
        setLoadError(getApiErrorMessage(err, "Unable to load your profile."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    return () => {
      if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const syncUserState = (updated: API.UserProfile) => {
    setProfile(updated);
    setUser({
      id: updated.id,
      email: updated.email,
      nick_name: updated.nick_name,
      full_name: updated.full_name,
      role: updated.role,
      avatarUrl: updated.avatarUrl,
    });
    void queryClient.invalidateQueries({ queryKey: ["leader-board"] });
  };

  const displayName = profile?.full_name?.trim() || profile?.nick_name || user?.nick_name || "Player";
  const handle = profile?.nick_name || user?.nick_name || "player";
  const h = hue(displayName);
  const avBg = `var(--${h}s)`;
  const avFg = `var(--${h}t)`;
  const ini = initials(displayName);
  const tier = useMemo(() => tierFor(profile?.points ?? 0), [profile?.points]);

  const resolvedCurrentAvatar = API.resolveAvatarUrl(profile?.avatarUrl ?? user?.avatarUrl);
  const activeAvatarSrc = avatarPreview || resolvedCurrentAvatar;

  const infoDirty =
    profile !== null &&
    (fullName.trim() !== (profile.full_name || "").trim() ||
      nickName.trim() !== (profile.nick_name || "").trim());

  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setInfoError(null);
    setInfoSuccess(null);

    const nextFull = fullName.trim();
    const nextNick = nickName.trim();

    if (nextFull.length < 2 || nextFull.length > 80) {
      setInfoError("Display name must be between 2 and 80 characters.");
      return;
    }
    if (!USERNAME_REGEX.test(nextNick)) {
      setInfoError(
        "Username must be 3-20 characters using letters, numbers, dots, dashes, or underscores.",
      );
      return;
    }

    setSavingInfo(true);
    try {
      const res = await API.updateMyProfile({ full_name: nextFull, nick_name: nextNick });
      syncUserState(res.data);
      setFullName(res.data.full_name);
      setNickName(res.data.nick_name);
      setInfoSuccess("Profile details updated.");
      showToast({
        icon: "circle-check",
        bg: "var(--Gs)",
        fg: "var(--Gt)",
        title: "Profile updated",
        msg: "Your display name and username are now live.",
      });
    } catch (err) {
      if ((err as any)?.response?.status === 401) {
        router.replace(`/login?callbackUrl=${encodeURIComponent("/profile")}`);
        return;
      }
      setInfoError(getApiErrorMessage(err, "Failed to update profile."));
    } finally {
      setSavingInfo(false);
    }
  }

  function handleSelectAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarError(null);

    if (!ALLOWED_MIME_TYPES.has(file.type) || !ALLOWED_EXTENSIONS.test(file.name)) {
      setAvatarError("Please select a JPG, JPEG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setAvatarError("Profile picture must be 2 MB or smaller.");
      e.target.value = "";
      return;
    }

    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  function handleCancelAvatarSelection() {
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(null);
    setAvatarPreview(null);
    setAvatarError(null);
    if (avatarInputRef.current) avatarInputRef.current.value = "";
  }

  async function handleUploadAvatar() {
    if (!avatarFile) return;
    setAvatarError(null);
    setSavingAvatar(true);
    try {
      const res = await API.updateMyAvatar(avatarFile);
      syncUserState(res.data);
      handleCancelAvatarSelection();
      showToast({
        icon: "circle-check",
        bg: "var(--Gs)",
        fg: "var(--Gt)",
        title: "Avatar updated",
        msg: "Your new profile picture appears on your profile and leaderboard.",
      });
    } catch (err) {
      if ((err as any)?.response?.status === 401) {
        router.replace(`/login?callbackUrl=${encodeURIComponent("/profile")}`);
        return;
      }
      setAvatarError(getApiErrorMessage(err, "Failed to upload profile picture."));
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setAvatarError(null);
    setSavingAvatar(true);
    try {
      const res = await API.removeMyAvatar();
      syncUserState(res.data);
      handleCancelAvatarSelection();
      showToast({
        icon: "circle-check",
        bg: "var(--Gs)",
        fg: "var(--Gt)",
        title: "Avatar removed",
        msg: "Default initials avatar restored.",
      });
    } catch (err) {
      if ((err as any)?.response?.status === 401) {
        router.replace(`/login?callbackUrl=${encodeURIComponent("/profile")}`);
        return;
      }
      setAvatarError(getApiErrorMessage(err, "Failed to remove profile picture."));
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!profile) return;
    setPwError(null);
    setPwSuccess(null);

    if (profile.hasPassword && !currentPassword) {
      setPwError("Please enter your current password.");
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      setPwError("New password must be between 8 and 128 characters.");
      return;
    }
    if (!PASSWORD_POLICY_REGEX.test(newPassword)) {
      setPwError(
        "Password must include at least one uppercase letter, one lowercase letter, and one number or special character.",
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("New password and confirmation do not match.");
      return;
    }

    setSavingPw(true);
    try {
      const res = profile.hasPassword
        ? await API.changeMyPassword({ currentPassword, newPassword, confirmPassword })
        : await API.setMyPassword({ newPassword, confirmPassword });

      syncUserState(res.data);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwSuccess(
        res.message ||
          (profile.hasPassword
            ? "Password changed successfully. Other active sessions have been signed out."
            : "Password set successfully. You can now sign in with email and password or Google."),
      );
      showToast({
        icon: "shield",
        bg: "var(--Gs)",
        fg: "var(--Gt)",
        title: profile.hasPassword ? "Password changed" : "Password set",
        msg: "Your account security settings have been updated.",
      });
    } catch (err) {
      if ((err as any)?.response?.status === 401) {
        router.replace(`/login?callbackUrl=${encodeURIComponent("/profile")}`);
        return;
      }
      setPwError(getApiErrorMessage(err, "Failed to update password."));
    } finally {
      setSavingPw(false);
    }
  }

  const pad = desk ? "32px 28px 100px" : "20px 16px 120px";

  if (loading) {
    return (
      <main style={{ maxWidth: 980, margin: "0 auto", padding: pad }}>
        <div
          style={{
            borderRadius: 22,
            background: "var(--s1)",
            border: "1px solid var(--ln)",
            padding: 32,
            display: "flex",
            alignItems: "center",
            gap: 12,
            color: "var(--fg2)",
          }}
        >
          <Icon n="loader" s={20} />
          <span>Loading your profile settings...</span>
        </div>
      </main>
    );
  }

  if (loadError || !profile) {
    return (
      <main style={{ maxWidth: 980, margin: "0 auto", padding: pad }}>
        <div
          style={{
            borderRadius: 22,
            background: "var(--Rs)",
            border: "1px solid rgba(234,67,53,.35)",
            padding: 24,
            color: "var(--Rt)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
          }}
        >
          <b>Could not load profile</b>
          <span style={{ fontSize: 14 }}>{loadError || "Unknown error."}</span>
        </div>
      </main>
    );
  }

  const authMethodLabel =
    profile.authProvider === "both"
      ? "Google + Email & Password"
      : profile.authProvider === "google"
        ? "Google Sign-In"
        : "Email & Password";

  return (
    <main
      style={{
        maxWidth: 980,
        margin: "0 auto",
        padding: pad,
        display: "flex",
        flexDirection: "column",
        gap: 22,
        boxSizing: "border-box",
      }}
    >
      {/* ---------------- Profile Summary Banner ---------------- */}
      <section
        style={{
          borderRadius: 22,
          background: "var(--s1)",
          border: "1px solid var(--ln)",
          overflow: "hidden",
        }}
      >
        <Stripe h={4} />
        <div
          style={{
            padding: desk ? 28 : 20,
            display: "flex",
            flexWrap: "wrap",
            gap: 20,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18, minWidth: 0 }}>
            <div
              style={{
                width: desk ? 80 : 64,
                height: desk ? 80 : 64,
                borderRadius: 20,
                background: avBg,
                color: avFg,
                display: "grid",
                placeItems: "center",
                fontFamily: "var(--fd)",
                fontWeight: 800,
                fontSize: desk ? 26 : 20,
                border: "2px solid var(--ln2)",
                overflow: "hidden",
                flex: "none",
              }}
            >
              {activeAvatarSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeAvatarSrc}
                  alt={displayName}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                ini
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                <h1
                  style={{
                    margin: 0,
                    fontFamily: "var(--fd)",
                    fontWeight: 800,
                    fontSize: desk ? 28 : 22,
                    letterSpacing: "-.02em",
                  }}
                >
                  {displayName}
                </h1>
                <span
                  style={{
                    fontSize: 11,
                    fontWeight: 800,
                    letterSpacing: ".06em",
                    textTransform: "uppercase",
                    padding: "4px 9px",
                    borderRadius: 99,
                    background: "var(--Bs)",
                    color: "var(--Bt)",
                  }}
                >
                  {profile.role}
                </span>
              </div>
              <span style={{ fontSize: 14, color: "var(--fg2)" }}>
                @{handle} · {tier.name}
              </span>
              <span style={{ fontSize: 12.5, color: "var(--fg3)" }}>
                Member since {formatDate(profile.createdAt)}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3,minmax(0,1fr))",
              gap: 10,
              flex: desk ? "0 1 360px" : "1 1 100%",
            }}
          >
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 14,
                background: "var(--bg2)",
                border: "1px solid var(--ln)",
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--fg3)", letterSpacing: ".06em" }}>
                POINTS
              </div>
              <div style={{ fontFamily: "var(--fd)", fontWeight: 800, fontSize: 20, color: "var(--Yt)", marginTop: 4 }}>
                {profile.points.toLocaleString()}
              </div>
            </div>
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 14,
                background: "var(--bg2)",
                border: "1px solid var(--ln)",
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--fg3)", letterSpacing: ".06em" }}>
                RANK
              </div>
              <div style={{ fontFamily: "var(--fd)", fontWeight: 800, fontSize: 20, marginTop: 4 }}>
                {profile.rank ? `#${profile.rank}` : "—"}
              </div>
            </div>
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 14,
                background: "var(--bg2)",
                border: "1px solid var(--ln)",
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: "var(--fg3)", letterSpacing: ".06em" }}>
                SOLVED
              </div>
              <div style={{ fontFamily: "var(--fd)", fontWeight: 800, fontSize: 20, color: "var(--Gt)", marginTop: 4 }}>
                {profile.solvedCount}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------- Grid: Profile Info + Avatar ---------------- */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: desk ? "minmax(0,1.25fr) minmax(0,0.9fr)" : "minmax(0,1fr)",
          gap: 20,
          alignItems: "start",
        }}
      >
        {/* Profile Information */}
        <section
          style={{
            borderRadius: 20,
            background: "var(--s1)",
            border: "1px solid var(--ln)",
            padding: desk ? 24 : 18,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontFamily: "var(--fd)", fontWeight: 800, fontSize: 18 }}>
              Profile Information
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--fg3)" }}>
              Customize your public leaderboard display name and unique username.
            </p>
          </div>

          <form onSubmit={handleSaveInfo} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600 }}>
                Display Name
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: "2px 7px",
                    borderRadius: 6,
                    background: "var(--Gs)",
                    color: "var(--Gt)",
                  }}
                >
                  LEADERBOARD
                </span>
              </span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={80}
                required
                placeholder="Your display name"
                style={{
                  height: 44,
                  borderRadius: 12,
                  border: "1px solid var(--ln2)",
                  background: "var(--bg)",
                  color: "var(--fg)",
                  padding: "0 14px",
                  font: "400 14.5px var(--fu)",
                  outline: "none",
                }}
              />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, fontWeight: 600 }}>
                Username
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: "2px 7px",
                    borderRadius: 6,
                    background: "var(--s2)",
                    color: "var(--fg3)",
                  }}
                >
                  UNIQUE HANDLE
                </span>
              </span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: 44,
                  borderRadius: 12,
                  border: "1px solid var(--ln2)",
                  background: "var(--bg)",
                  padding: "0 14px",
                  gap: 6,
                }}
              >
                <span style={{ color: "var(--fg3)", fontWeight: 700 }}>@</span>
                <input
                  type="text"
                  value={nickName}
                  onChange={(e) => setNickName(e.target.value)}
                  maxLength={20}
                  required
                  placeholder="your_username"
                  style={{
                    flex: 1,
                    height: "100%",
                    border: 0,
                    background: "transparent",
                    color: "var(--fg)",
                    font: "400 14.5px var(--fu)",
                    outline: "none",
                  }}
                />
              </div>
              <span style={{ fontSize: 12, color: "var(--fg3)" }}>
                3–20 characters: letters, numbers, dots, dashes, or underscores.
              </span>
            </label>

            {infoError ? (
              <div
                role="alert"
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "var(--Rs)",
                  color: "var(--Rt)",
                  fontSize: 13,
                }}
              >
                {infoError}
              </div>
            ) : null}

            {infoSuccess ? (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "var(--Gs)",
                  color: "var(--Gt)",
                  fontSize: 13,
                }}
              >
                {infoSuccess}
              </div>
            ) : null}

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
              <button
                type="submit"
                disabled={savingInfo || !infoDirty}
                style={{
                  height: 42,
                  padding: "0 20px",
                  borderRadius: 12,
                  border: 0,
                  background: "var(--btn)",
                  color: "#fff",
                  font: "700 14px var(--fu)",
                  cursor: savingInfo || !infoDirty ? "not-allowed" : "pointer",
                  opacity: savingInfo || !infoDirty ? 0.55 : 1,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                {savingInfo ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </section>

        {/* Avatar Section */}
        <section
          style={{
            borderRadius: 20,
            background: "var(--s1)",
            border: "1px solid var(--ln)",
            padding: desk ? 24 : 18,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontFamily: "var(--fd)", fontWeight: 800, fontSize: 18 }}>
              Profile Picture
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--fg3)" }}>
              JPG, PNG, or WEBP up to 2 MB. Shown on the leaderboard and navbar.
            </p>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              padding: 14,
              borderRadius: 14,
              background: "var(--bg)",
              border: "1px solid var(--ln2)",
            }}
          >
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: 16,
                background: avBg,
                color: avFg,
                display: "grid",
                placeItems: "center",
                fontFamily: "var(--fd)",
                fontWeight: 800,
                fontSize: 22,
                overflow: "hidden",
                flex: "none",
                border: "1px solid var(--ln)",
              }}
            >
              {activeAvatarSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={activeAvatarSrc}
                  alt="Avatar preview"
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                />
              ) : (
                ini
              )}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
              <b style={{ fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {avatarFile
                  ? avatarFile.name
                  : resolvedCurrentAvatar
                    ? "Custom profile picture"
                    : "Default initials avatar"}
              </b>
              <span style={{ fontSize: 12.5, color: "var(--fg3)" }}>
                {avatarFile ? "Ready to save preview" : "Visible across leaderboard & profile"}
              </span>
            </div>
          </div>

          <input
            ref={avatarInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            onChange={handleSelectAvatar}
            style={{ display: "none" }}
          />

          {avatarError ? (
            <div
              role="alert"
              style={{
                padding: "10px 12px",
                borderRadius: 10,
                background: "var(--Rs)",
                color: "var(--Rt)",
                fontSize: 13,
              }}
            >
              {avatarError}
            </div>
          ) : null}

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button
              type="button"
              disabled={savingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              style={{
                height: 40,
                padding: "0 14px",
                borderRadius: 11,
                border: "1px solid var(--ln2)",
                background: "var(--s2)",
                color: "var(--fg)",
                font: "600 13.5px var(--fu)",
                cursor: savingAvatar ? "not-allowed" : "pointer",
              }}
            >
              {activeAvatarSrc ? "Choose new image" : "Choose image"}
            </button>

            {avatarFile ? (
              <>
                <button
                  type="button"
                  disabled={savingAvatar}
                  onClick={handleUploadAvatar}
                  style={{
                    height: 40,
                    padding: "0 16px",
                    borderRadius: 11,
                    border: 0,
                    background: "var(--btn)",
                    color: "#fff",
                    font: "700 13.5px var(--fu)",
                    cursor: savingAvatar ? "not-allowed" : "pointer",
                  }}
                >
                  {savingAvatar ? "Uploading..." : "Save picture"}
                </button>
                <button
                  type="button"
                  disabled={savingAvatar}
                  onClick={handleCancelAvatarSelection}
                  style={{
                    height: 40,
                    padding: "0 12px",
                    borderRadius: 11,
                    border: 0,
                    background: "transparent",
                    color: "var(--fg3)",
                    font: "600 13px var(--fu)",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
              </>
            ) : resolvedCurrentAvatar ? (
              <button
                type="button"
                disabled={savingAvatar}
                onClick={handleRemoveAvatar}
                style={{
                  height: 40,
                  padding: "0 14px",
                  borderRadius: 11,
                  border: "1px solid rgba(234,67,53,.35)",
                  background: "var(--Rs)",
                  color: "var(--Rt)",
                  font: "600 13.5px var(--fu)",
                  cursor: savingAvatar ? "not-allowed" : "pointer",
                }}
              >
                {savingAvatar ? "Removing..." : "Remove picture"}
              </button>
            ) : null}
          </div>
        </section>
      </div>

      {/* ---------------- Grid: Security & Password + Account Info ---------------- */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: desk ? "minmax(0,1.25fr) minmax(0,0.9fr)" : "minmax(0,1fr)",
          gap: 20,
          alignItems: "start",
        }}
      >
        {/* Security & Password */}
        <section
          style={{
            borderRadius: 20,
            background: "var(--s1)",
            border: "1px solid var(--ln)",
            padding: desk ? 24 : 18,
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontFamily: "var(--fd)", fontWeight: 800, fontSize: 18 }}>
              {profile.hasPassword ? "Change Password" : "Set Account Password"}
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--fg3)" }}>
              {profile.hasPassword
                ? "Changing your password invalidates all other active sessions."
                : "Your account currently uses Google Sign-In. Set a password to also sign in with your email."}
            </p>
          </div>

          <form onSubmit={handlePasswordSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {profile.hasPassword ? (
              <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span style={{ fontSize: 13.5, fontWeight: 600 }}>Current password</span>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    height: 44,
                    borderRadius: 12,
                    border: "1px solid var(--ln2)",
                    background: "var(--bg)",
                    padding: "0 10px 0 14px",
                  }}
                >
                  <input
                    type={showCurrentPw ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    placeholder="Enter current password"
                    style={{
                      flex: 1,
                      height: "100%",
                      border: 0,
                      background: "transparent",
                      color: "var(--fg)",
                      font: "400 14.5px var(--fu)",
                      outline: "none",
                    }}
                  />
                  <button
                    type="button"
                    aria-label={showCurrentPw ? "Hide current password" : "Show current password"}
                    onClick={() => setShowCurrentPw((v) => !v)}
                    style={{
                      border: 0,
                      background: "transparent",
                      color: "var(--fg3)",
                      cursor: "pointer",
                      padding: 6,
                      display: "grid",
                      placeItems: "center",
                    }}
                  >
                    <Icon n={showCurrentPw ? "eye-off" : "eye"} s={16} />
                  </button>
                </div>
              </label>
            ) : null}

            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>New password</span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: 44,
                  borderRadius: 12,
                  border: "1px solid var(--ln2)",
                  background: "var(--bg)",
                  padding: "0 10px 0 14px",
                }}
              >
                <input
                  type={showNewPw ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="At least 8 characters"
                  style={{
                    flex: 1,
                    height: "100%",
                    border: 0,
                    background: "transparent",
                    color: "var(--fg)",
                    font: "400 14.5px var(--fu)",
                    outline: "none",
                  }}
                />
                <button
                  type="button"
                  aria-label={showNewPw ? "Hide new password" : "Show new password"}
                  onClick={() => setShowNewPw((v) => !v)}
                  style={{
                    border: 0,
                    background: "transparent",
                    color: "var(--fg3)",
                    cursor: "pointer",
                    padding: 6,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Icon n={showNewPw ? "eye-off" : "eye"} s={16} />
                </button>
              </div>
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: 13.5, fontWeight: 600 }}>Confirm new password</span>
              <input
                type={showNewPw ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Re-enter new password"
                style={{
                  height: 44,
                  borderRadius: 12,
                  border: "1px solid var(--ln2)",
                  background: "var(--bg)",
                  color: "var(--fg)",
                  padding: "0 14px",
                  font: "400 14.5px var(--fu)",
                  outline: "none",
                }}
              />
              <span style={{ fontSize: 12, color: "var(--fg3)" }}>
                Minimum 8 characters with uppercase, lowercase, and a number or symbol.
              </span>
            </label>

            {pwError ? (
              <div
                role="alert"
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "var(--Rs)",
                  color: "var(--Rt)",
                  fontSize: 13,
                }}
              >
                {pwError}
              </div>
            ) : null}

            {pwSuccess ? (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: "var(--Gs)",
                  color: "var(--Gt)",
                  fontSize: 13,
                }}
              >
                {pwSuccess}
              </div>
            ) : null}

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 4 }}>
              <button
                type="submit"
                disabled={savingPw}
                style={{
                  height: 42,
                  padding: "0 20px",
                  borderRadius: 12,
                  border: 0,
                  background: "var(--btn)",
                  color: "#fff",
                  font: "700 14px var(--fu)",
                  cursor: savingPw ? "not-allowed" : "pointer",
                  opacity: savingPw ? 0.6 : 1,
                }}
              >
                {savingPw
                  ? "Updating..."
                  : profile.hasPassword
                    ? "Update password"
                    : "Set password"}
              </button>
            </div>
          </form>
        </section>

        {/* Account Information */}
        <section
          style={{
            borderRadius: 20,
            background: "var(--s1)",
            border: "1px solid var(--ln)",
            padding: desk ? 24 : 18,
            display: "flex",
            flexDirection: "column",
            gap: 14,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontFamily: "var(--fd)", fontWeight: 800, fontSize: 18 }}>
              Account Information
            </h2>
            <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--fg3)" }}>
              Read-only account identity and authentication details.
            </p>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ padding: 12, borderRadius: 12, background: "var(--bg2)", border: "1px solid var(--ln)" }}>
              <div style={{ fontSize: 11.5, color: "var(--fg3)", fontWeight: 700, textTransform: "uppercase" }}>
                Email Address
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 600, marginTop: 4, wordBreak: "break-word" }}>
                {profile.email}
              </div>
            </div>

            <div style={{ padding: 12, borderRadius: 12, background: "var(--bg2)", border: "1px solid var(--ln)" }}>
              <div style={{ fontSize: 11.5, color: "var(--fg3)", fontWeight: 700, textTransform: "uppercase" }}>
                Sign-in Method
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 600, marginTop: 4 }}>
                {authMethodLabel}
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 12, background: "var(--bg2)", border: "1px solid var(--ln)" }}>
                <div style={{ fontSize: 11, color: "var(--fg3)", fontWeight: 700, textTransform: "uppercase" }}>
                  Created
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 4 }}>
                  {formatDate(profile.createdAt)}
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 12, background: "var(--bg2)", border: "1px solid var(--ln)" }}>
                <div style={{ fontSize: 11, color: "var(--fg3)", fontWeight: 700, textTransform: "uppercase" }}>
                  Updated
                </div>
                <div style={{ fontSize: 13.5, fontWeight: 600, marginTop: 4 }}>
                  {formatDate(profile.updatedAt)}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
