"use client";

import { useEffect, useId, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

interface AvatarPickerProps {
  file: File | null;
  previewUrl: string | null;
  fallbackInitials: string;
  fallbackBg: string;
  fallbackFg: string;
  disabled?: boolean;
  onChange: (file: File | null, previewUrl: string | null) => void;
}

export function AvatarPicker({
  file,
  previewUrl,
  fallbackInitials,
  fallbackBg,
  fallbackFg,
  disabled = false,
  onChange,
}: AvatarPickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0];
    if (!selected) return;

    if (!ALLOWED_MIME_TYPES.has(selected.type) || !ALLOWED_EXTENSIONS.test(selected.name)) {
      setError("Please select a JPG, JPEG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }

    if (selected.size > MAX_AVATAR_BYTES) {
      setError("Profile picture must be 2 MB or smaller.");
      e.target.value = "";
      return;
    }

    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(selected);
    onChange(selected, nextUrl);
  }

  function handleRemove() {
    setError(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (inputRef.current) inputRef.current.value = "";
    onChange(null, null);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      <label htmlFor={inputId} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, fontWeight: 600 }}>
        Profile picture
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
          OPTIONAL
        </span>
      </label>

      <div
        style={{
          padding: 10,
          borderRadius: 12,
          background: "var(--bg)",
          border: `1px solid ${error ? "var(--R)" : "var(--ln2)"}`,
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            overflow: "hidden",
            flex: "none",
            display: "grid",
            placeItems: "center",
            fontWeight: 700,
            background: fallbackBg,
            color: fallbackFg,
            border: "1px solid var(--ln)",
          }}
        >
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Profile picture preview"
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            fallbackInitials
          )}
        </div>

        <div style={{ flex: 1, minWidth: 140 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--fg)", wordBreak: "break-word" }}>
            {file ? file.name : "Using default avatar"}
          </div>
          <div style={{ fontSize: 12, color: "var(--fg3)" }}>
            JPG, PNG or WEBP · Max 2 MB
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
            onChange={handleFileChange}
            disabled={disabled}
            aria-label="Upload optional profile picture"
            style={{ display: "none" }}
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => inputRef.current?.click()}
            style={{
              height: 36,
              padding: "0 12px",
              borderRadius: 10,
              border: "1px solid var(--ln2)",
              background: "var(--s2)",
              color: "var(--fg)",
              font: "600 12.5px var(--fu)",
              cursor: disabled ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Icon n="image" s={14} />
            {file ? "Replace" : "Choose"}
          </button>
          {file && (
            <button
              type="button"
              disabled={disabled}
              onClick={handleRemove}
              aria-label="Remove selected profile picture"
              style={{
                height: 36,
                padding: "0 10px",
                borderRadius: 10,
                border: "1px solid var(--ln2)",
                background: "transparent",
                color: "var(--Rt)",
                font: "600 12.5px var(--fu)",
                cursor: disabled ? "not-allowed" : "pointer",
              }}
            >
              Remove
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" style={{ fontSize: 12.5, color: "var(--Rt)" }}>
          {error}
        </div>
      )}
    </div>
  );
}
