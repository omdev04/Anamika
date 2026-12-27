"use client";

import { useMemo, useState, type CSSProperties, type ChangeEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  History,
  RotateCcw,
  Save,
  Send,
  Upload,
} from "lucide-react";
import {
  ALLOWED_BODY_FONTS,
  ALLOWED_HEADING_FONTS,
  ALLOWED_MONO_FONTS,
  DEFAULT_TYPOGRAPHY,
  type AdminBrandingWorkspace,
} from "@/modules/branding/constants";
import { checkThemeContrastWarnings } from "@/modules/branding/contrast";
import type { StoreBrandingData } from "@/modules/branding/service";
import {
  DEFAULT_THEME_TOKENS,
  HEX_COLOR_REGEX,
  THEME_TOKEN_KEYS,
  themeTokensToCssVars,
  type ThemeTokenKey,
  type ThemeTokens,
} from "@/modules/branding/tokens";
import { buildOptionalFontsStylesheetUrl, resolveFontCssValue } from "@/lib/fonts";

const TOKEN_LABELS: Record<ThemeTokenKey, { label: string; hint: string }> = {
  primary: { label: "Primary", hint: "Headings & brand anchors" },
  secondary: { label: "Secondary", hint: "Highlights & active tabs" },
  accent: { label: "Accent", hint: "Badges & callouts" },
  primaryButton: { label: "Primary Button", hint: "Main CTA fill" },
  buttonText: { label: "Button Text", hint: "Primary CTA label" },
  pageBg: { label: "Page Background", hint: "Main storefront canvas" },
  surfaceBg: { label: "Surface Mint", hint: "Cards & section bands" },
  bodyText: { label: "Body Text", hint: "Primary reading copy" },
  mutedText: { label: "Muted Text", hint: "Subtitles & captions" },
  border: { label: "Border", hint: "Dividers & card outlines" },
  headerBg: { label: "Header Background", hint: "Logo badge & top bar" },
  footerBg: { label: "Footer Background", hint: "Footer dark band" },
};

interface AppearanceEditorProps {
  initialWorkspace: AdminBrandingWorkspace;
  canWrite: boolean;
  dbOffline?: boolean;
}

export function AppearanceEditor({
  initialWorkspace,
  canWrite,
  dbOffline = false,
}: AppearanceEditorProps) {
  const [branding, setBranding] = useState<StoreBrandingData>(initialWorkspace.draftBranding);
  const [tokens, setTokens] = useState<ThemeTokens>(initialWorkspace.draftTheme.tokens);
  const [headingFont, setHeadingFont] = useState(initialWorkspace.draftTheme.headingFont);
  const [bodyFont, setBodyFont] = useState(initialWorkspace.draftTheme.bodyFont);
  const [monoFont, setMonoFont] = useState(initialWorkspace.draftTheme.monoFont);
  const [versions, setVersions] = useState(initialWorkspace.versions);
  const [changeLogs, setChangeLogs] = useState(initialWorkspace.changeLogs);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [uploadingKind, setUploadingKind] = useState<"logo" | "favicon" | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const allHexValid = useMemo(
    () => THEME_TOKEN_KEYS.every((k) => HEX_COLOR_REGEX.test(tokens[k])),
    [tokens]
  );

  const contrastWarnings = useMemo(() => {
    if (!allHexValid) return [];
    return checkThemeContrastWarnings(tokens);
  }, [tokens, allHexValid]);

  const previewVars = useMemo(() => {
    const base = (() => {
      try {
        return themeTokensToCssVars(tokens);
      } catch {
        return themeTokensToCssVars(DEFAULT_THEME_TOKENS);
      }
    })();
    return {
      ...base,
      "--font-heading": resolveFontCssValue(headingFont, DEFAULT_TYPOGRAPHY.headingFont),
      "--font-sans": resolveFontCssValue(bodyFont, DEFAULT_TYPOGRAPHY.bodyFont),
      "--font-mono": resolveFontCssValue(monoFont, DEFAULT_TYPOGRAPHY.monoFont),
      fontFamily: resolveFontCssValue(bodyFont, DEFAULT_TYPOGRAPHY.bodyFont),
    } as CSSProperties;
  }, [tokens, headingFont, bodyFont, monoFont]);

  const optionalFontsPreviewUrl = useMemo(
    () => buildOptionalFontsStylesheetUrl([headingFont, bodyFont, monoFont]),
    [headingFont, bodyFont, monoFont]
  );

  async function refreshWorkspace(syncDraft = false) {
    const res = await fetch("/api/admin/branding", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as AdminBrandingWorkspace;
    setVersions(data.versions);
    setChangeLogs(data.changeLogs);
    if (syncDraft) {
      setBranding(data.draftBranding);
      setTokens(data.draftTheme.tokens);
      setHeadingFont(data.draftTheme.headingFont);
      setBodyFont(data.draftTheme.bodyFont);
      setMonoFont(data.draftTheme.monoFont);
    }
  }

  async function handleUploadAsset(kind: "logo" | "favicon", event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    setUploadingKind(kind);

    try {
      const formData = new FormData();
      formData.append("kind", kind);
      formData.append("file", file);

      const res = await fetch("/api/admin/branding/upload", {
        method: "POST",
        body: formData,
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || `Failed to upload ${kind}` });
        return;
      }

      setBranding((prev) => ({
        ...prev,
        ...(kind === "logo" ? { logoUrl: json.url } : { faviconUrl: json.url }),
      }));
      setFeedback({
        type: "ok",
        text: `${kind === "logo" ? "Logo" : "Favicon"} uploaded & sanitized. Save Draft or Publish Live to apply.`,
      });
    } catch {
      setFeedback({ type: "err", text: `Network error while uploading ${kind}` });
    } finally {
      setUploadingKind(null);
      event.target.value = "";
    }
  }

  async function submitBrandingAction(action: "save_draft" | "publish" | "reset" | "rollback", versionId?: string) {
    if (!allHexValid && (action === "save_draft" || action === "publish")) {
      setFeedback({ type: "err", text: "Every colour token must be a valid 6-digit hex code (#RRGGBB)." });
      return;
    }

    setBusyAction(action);
    setFeedback(null);

    try {
      const payload =
        action === "reset"
          ? { action: "reset", publishImmediately: false }
          : action === "rollback"
            ? { action: "rollback", versionId }
            : {
                action,
                branding: {
                  ...branding,
                  logoUrl: branding.logoUrl || null,
                  faviconUrl: branding.faviconUrl || null,
                  gstin: branding.gstin || null,
                },
                theme: {
                  tokens,
                  headingFont,
                  bodyFont,
                  monoFont,
                },
              };

      const res = await fetch("/api/admin/branding", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setFeedback({ type: "err", text: json.error || "Action failed" });
        return;
      }

      if (action === "reset") {
        setTokens({ ...DEFAULT_THEME_TOKENS });
        setHeadingFont(DEFAULT_TYPOGRAPHY.headingFont);
        setBodyFont(DEFAULT_TYPOGRAPHY.bodyFont);
        setMonoFont(DEFAULT_TYPOGRAPHY.monoFont);
        setFeedback({
          type: "ok",
          text: "Draft tokens reset to Section 20 defaults. Click Publish Live to push to storefront.",
        });
      } else if (action === "save_draft") {
        setFeedback({
          type: "ok",
          text: "Draft saved safely. Public storefront remains unchanged until you Publish Live.",
        });
      } else if (action === "publish") {
        setFeedback({
          type: "ok",
          text: "Published live! Storefront CSS tokens, branding, and metadata updated.",
        });
      } else if (action === "rollback") {
        setFeedback({ type: "ok", text: "Rolled back and published the selected theme version." });
      }

      await refreshWorkspace(action === "rollback" || action === "reset");
    } catch {
      setFeedback({ type: "err", text: "Failed to reach /api/admin/branding" });
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-red-200 bg-red-50 text-red-900"
          }`}
        >
          {feedback.type === "ok" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Action Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-brand-border bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-heading text-base font-bold text-brand-primary">
            Theme Draft & Publishing Controls
          </h2>
          <p className="text-xs text-brand-muted">
            Draft edits never affect the live storefront until you click Publish Live.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!canWrite || dbOffline || busyAction !== null}
            onClick={() => submitBrandingAction("reset")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-border px-4 text-xs font-semibold text-brand-primary transition hover:bg-brand-mint disabled:opacity-50"
          >
            <RotateCcw className="h-4 w-4" />
            Reset to Default
          </button>
          <button
            type="button"
            disabled={!canWrite || dbOffline || busyAction !== null}
            onClick={() => submitBrandingAction("save_draft")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-brand-primary px-4 text-xs font-semibold text-brand-primary transition hover:bg-brand-mint disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {busyAction === "save_draft" ? "Saving..." : "Save Draft"}
          </button>
          <button
            type="button"
            disabled={!canWrite || dbOffline || busyAction !== null}
            onClick={() => submitBrandingAction("publish")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-brand-primary-button px-5 text-xs font-semibold text-brand-button-text transition hover:opacity-90 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            {busyAction === "publish" ? "Publishing..." : "Publish Live"}
          </button>
        </div>
      </div>

      {/* Main Grid: Controls + Live Preview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          {/* Brand Identity & Asset Uploader */}
          <section className="rounded-2xl border border-brand-border bg-white p-5">
            <h3 className="font-heading text-base font-bold text-brand-primary">
              Brand Identity & Assets
            </h3>
            <p className="mt-0.5 text-xs text-brand-muted">
              Supports PNG, WebP, and sanitized SVG (plus ICO for favicons, max 2MB).
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-brand-primary">
                  Store Name
                  <input
                    type="text"
                    value={branding.storeName}
                    onChange={(e) => setBranding((b) => ({ ...b, storeName: e.target.value }))}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-primary">
                  Tagline
                  <input
                    type="text"
                    value={branding.tagline}
                    onChange={(e) => setBranding((b) => ({ ...b, tagline: e.target.value }))}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-primary">
                  Support Email
                  <input
                    type="email"
                    value={branding.supportEmail}
                    onChange={(e) => setBranding((b) => ({ ...b, supportEmail: e.target.value }))}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-primary">
                  Support Phone
                  <input
                    type="text"
                    value={branding.supportPhone}
                    onChange={(e) => setBranding((b) => ({ ...b, supportPhone: e.target.value }))}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-primary">
                  WhatsApp Number
                  <input
                    type="text"
                    value={branding.whatsappNumber}
                    onChange={(e) => setBranding((b) => ({ ...b, whatsappNumber: e.target.value }))}
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </label>
              </div>
              <div>
                <label className="block text-xs font-semibold text-brand-primary">
                  GSTIN (Optional)
                  <input
                    type="text"
                    value={branding.gstin ?? ""}
                    onChange={(e) =>
                      setBranding((b) => ({ ...b, gstin: e.target.value || null }))
                    }
                    className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                  />
                </label>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-brand-primary">
                Store Address
                <input
                  type="text"
                  value={branding.address}
                  onChange={(e) => setBranding((b) => ({ ...b, address: e.target.value }))}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border px-3 text-sm"
                />
              </label>
            </div>

            {/* Logo & Favicon Uploads */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-brand-border bg-brand-bg p-3.5">
                <p className="text-xs font-semibold text-brand-primary">Store Logo</p>
                <p className="mt-0.5 text-[11px] text-brand-muted">PNG, WebP, or SVG</p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand-border bg-white">
                    {branding.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={branding.logoUrl}
                        alt="Logo preview"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="font-heading text-xs font-bold text-brand-muted">AG</span>
                    )}
                  </div>
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-brand-border bg-white px-3.5 text-xs font-semibold text-brand-primary hover:bg-brand-mint">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingKind === "logo" ? "Uploading..." : "Upload Logo"}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/svg+xml,.png,.webp,.svg"
                      disabled={!canWrite || dbOffline || uploadingKind !== null}
                      onChange={(e) => handleUploadAsset("logo", e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              <div className="rounded-xl border border-brand-border bg-brand-bg p-3.5">
                <p className="text-xs font-semibold text-brand-primary">Favicon</p>
                <p className="mt-0.5 text-[11px] text-brand-muted">PNG, WebP, SVG, or ICO</p>
                <div className="mt-3 flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-brand-border bg-white">
                    {branding.faviconUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={branding.faviconUrl}
                        alt="Favicon preview"
                        className="h-8 w-8 object-contain"
                      />
                    ) : (
                      <span className="font-heading text-xs font-bold text-brand-muted">ICO</span>
                    )}
                  </div>
                  <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-brand-border bg-white px-3.5 text-xs font-semibold text-brand-primary hover:bg-brand-mint">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{uploadingKind === "favicon" ? "Uploading..." : "Upload Favicon"}</span>
                    <input
                      type="file"
                      accept="image/png,image/webp,image/svg+xml,image/x-icon,.png,.webp,.svg,.ico"
                      disabled={!canWrite || dbOffline || uploadingKind !== null}
                      onChange={(e) => handleUploadAsset("favicon", e)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </div>
          </section>

          {/* 12 Named Colour Tokens */}
          <section className="rounded-2xl border border-brand-border bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-heading text-base font-bold text-brand-primary">
                  12 Theme Colour Tokens
                </h3>
                <p className="mt-0.5 text-xs text-brand-muted">
                  Strict 6-digit hex tokens mapped to safe CSS variables.
                </p>
              </div>
              {contrastWarnings.length > 0 ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {contrastWarnings.length} WCAG Contrast Warning(s)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  WCAG AA Pass
                </span>
              )}
            </div>

            {contrastWarnings.length > 0 && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900"
              >
                <p className="font-semibold">Contrast Accessibility Advisory:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4">
                  {contrastWarnings.map((w) => (
                    <li key={w.pair}>{w.message}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {THEME_TOKEN_KEYS.map((key) => {
                const meta = TOKEN_LABELS[key];
                const value = tokens[key];
                const valid = HEX_COLOR_REGEX.test(value);
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 rounded-xl border border-brand-border bg-brand-bg/50 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-brand-primary">
                        {meta.label}
                      </p>
                      <p className="truncate text-[11px] text-brand-muted">{meta.hint}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <input
                        type="color"
                        aria-label={`${meta.label} color picker`}
                        value={valid ? value : DEFAULT_THEME_TOKENS[key]}
                        onChange={(e) =>
                          setTokens((prev) => ({
                            ...prev,
                            [key]: e.target.value.toUpperCase(),
                          }))
                        }
                        className="h-11 w-11 cursor-pointer rounded-lg border border-brand-border bg-white p-1"
                      />
                      <input
                        type="text"
                        aria-label={`${meta.label} hex value`}
                        value={value}
                        maxLength={7}
                        onChange={(e) =>
                          setTokens((prev) => ({
                            ...prev,
                            [key]: e.target.value.toUpperCase(),
                          }))
                        }
                        className={`min-h-[44px] w-24 rounded-lg border px-2 font-mono text-xs uppercase ${
                          valid ? "border-brand-border bg-white" : "border-red-500 bg-red-50"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Typography */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block text-xs font-semibold text-brand-primary">
                Heading Font
                <select
                  value={headingFont}
                  onChange={(e) => setHeadingFont(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3 text-sm"
                >
                  {ALLOWED_HEADING_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-brand-primary">
                Body Font
                <select
                  value={bodyFont}
                  onChange={(e) => setBodyFont(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3 text-sm"
                >
                  {ALLOWED_BODY_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-semibold text-brand-primary">
                Price &amp; Code Font
                <select
                  value={monoFont}
                  onChange={(e) => setMonoFont(e.target.value)}
                  className="mt-1 min-h-[44px] w-full rounded-xl border border-brand-border bg-white px-3 text-sm"
                >
                  {ALLOWED_MONO_FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>
        </div>

        {/* Right Column: Live Storefront Preview + Version History */}
        <div className="space-y-6 xl:col-span-5">
          <section
            data-testid="appearance-live-preview"
            className="rounded-2xl border border-brand-border bg-white p-5"
          >
            {optionalFontsPreviewUrl && (
              <link rel="stylesheet" href={optionalFontsPreviewUrl} />
            )}
            <div className="mb-3 flex items-center gap-2">
              <Eye className="h-4 w-4 text-brand-secondary" />
              <h3 className="font-heading text-base font-bold text-brand-primary">
                Live Storefront Preview
              </h3>
            </div>

            <div
              style={previewVars}
              className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)]"
            >
              {/* Preview Header */}
              <div className="flex items-center justify-between bg-[var(--color-header-bg)] px-4 py-3 text-white">
                <div className="flex items-center gap-2">
                  {branding.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={branding.logoUrl}
                      alt={branding.storeName}
                      className="h-7 w-7 rounded-full bg-white object-contain p-0.5"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 text-[10px] font-bold">
                      AG
                    </span>
                  )}
                  <span className="font-heading text-xs font-bold uppercase tracking-wide">
                    {branding.storeName}
                  </span>
                </div>
                <span className="rounded-full bg-[var(--color-accent)] px-2 py-0.5 text-[10px] font-bold text-white">
                  PREVIEW
                </span>
              </div>

              {/* Preview Hero */}
              <div className="p-4">
                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-mint)] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-secondary)]">
                    {branding.tagline}
                  </p>
                  <h4 className="mt-1 font-heading text-base font-bold text-[var(--color-primary)]">
                    Classic Cotton Medical Apron
                  </h4>
                  <p className="mt-1 text-xs text-[var(--color-muted-text)]">
                    Breathable 220 GSM twill weave tailored for clinical shifts and hospital wards.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-heading text-sm font-bold tracking-tight text-[var(--color-primary)] tabular-nums">
                      ₹899
                    </span>
                    <button
                      type="button"
                      className="min-h-[36px] rounded-full bg-[var(--color-primary-button)] px-4 text-xs font-semibold text-[var(--color-button-text)]"
                    >
                      Add to Bag
                    </button>
                  </div>
                </div>
              </div>

              {/* Preview Footer */}
              <div className="bg-[var(--color-footer-bg)] px-4 py-2.5 text-[11px] text-white/80">
                {branding.supportEmail} • {branding.supportPhone}
              </div>
            </div>
          </section>

          {/* Version Rollback */}
          <section className="rounded-2xl border border-brand-border bg-white p-5">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-brand-secondary" />
              <h3 className="font-heading text-base font-bold text-brand-primary">
                Published Versions & Rollback
              </h3>
            </div>

            {versions.length === 0 ? (
              <p className="mt-3 text-xs text-brand-muted">
                No published versions recorded yet. Publish your first theme above to create a
                version snapshot.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {versions.map((ver, index) => (
                  <li
                    key={ver.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand-border p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-brand-primary">
                        {index === 0 ? "Active Live Version" : `Version ${versions.length - index}`}
                      </p>
                      <p className="text-[11px] text-brand-muted">
                        {ver.publishedAt
                          ? new Date(ver.publishedAt).toLocaleString("en-IN")
                          : new Date(ver.createdAt).toLocaleString("en-IN")}
                      </p>
                      <div className="mt-1.5 flex items-center gap-1">
                        {[
                          ver.tokens.primary,
                          ver.tokens.secondary,
                          ver.tokens.accent,
                          ver.tokens.pageBg,
                        ].map((hex, i) => (
                          <span
                            key={`${ver.id}-${i}`}
                            className="h-4 w-4 rounded-full border border-brand-border"
                            style={{ backgroundColor: hex }}
                            title={hex}
                          />
                        ))}
                      </div>
                    </div>
                    {index > 0 && (
                      <button
                        type="button"
                        disabled={!canWrite || dbOffline || busyAction !== null}
                        onClick={() => submitBrandingAction("rollback", ver.id)}
                        className="inline-flex min-h-[44px] items-center rounded-full border border-brand-border px-3 text-xs font-semibold text-brand-primary hover:bg-brand-mint disabled:opacity-50"
                      >
                        Rollback
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Change Log */}
          <section className="rounded-2xl border border-brand-border bg-white p-5">
            <h3 className="font-heading text-base font-bold text-brand-primary">
              Branding Change Log
            </h3>
            {changeLogs.length === 0 ? (
              <p className="mt-3 text-xs text-brand-muted">No branding changes logged yet.</p>
            ) : (
              <ul className="mt-3 space-y-2 text-xs">
                {changeLogs.slice(0, 8).map((log) => (
                  <li
                    key={log.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-brand-border/70 bg-brand-bg/50 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-brand-primary">
                        {log.action} ({log.section})
                      </p>
                      <p className="truncate text-[11px] text-brand-muted">
                        {log.actor?.name ?? "System"}
                      </p>
                    </div>
                    <span className="shrink-0 text-[11px] text-brand-muted">
                      {new Date(log.createdAt).toLocaleDateString("en-IN")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
