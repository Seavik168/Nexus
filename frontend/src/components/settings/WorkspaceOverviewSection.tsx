"use client";

import { useEffect, useState } from "react";
import {
  CheckIcon,
  ChevronRightIcon,
  SpinnerIcon,
} from "@/components/icons/IssueIcons";
import type { SettingsPageId } from "@/components/settings/settings-nav";
import { ErrorBanner } from "@/components/ui/StateViews";
import { ApiError, authApi, getErrorMessage, workspacesApi } from "@/lib/api";
import { formatShortDate, getInitials } from "@/lib/issue-meta";
import type {
  PlaneTheme,
  ThemeTransitionOrigin,
} from "@/lib/use-plane-theme";
import type { AuthMeResponse, WorkspaceSummary } from "@/types/auth";
import type { IssueLabel, IssueSummary } from "@/types/issue";

interface WorkspaceOverviewSectionProps {
  workspace: WorkspaceSummary | null;
  teamName: string;
  theme: PlaneTheme;
  onSetTheme: (theme: PlaneTheme, origin?: ThemeTransitionOrigin) => void;
  membersCount: number;
  issues: IssueSummary[];
  labels: IssueLabel[];
  onAuthChanged: (next: AuthMeResponse | null) => void;
  onOpenAuth: () => void;
  onNavigatePage: (page: SettingsPageId) => void;
}

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_NAME_LENGTH = 120;
const MAX_SLUG_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 1000;

export function WorkspaceOverviewSection({
  workspace,
  teamName,
  theme,
  onSetTheme,
  membersCount,
  issues,
  labels,
  onAuthChanged,
  onOpenAuth,
  onNavigatePage,
}: WorkspaceOverviewSectionProps) {
  const canEdit = workspace?.role === "owner" || workspace?.role === "admin";
  const initialName = workspace?.name ?? "Nexus Engineering";
  const initialSlug = workspace?.slug ?? "nexus-engineering";
  const initialDescription = workspace?.description ?? "";

  const [name, setName] = useState(initialName);
  const [slug, setSlug] = useState(initialSlug);
  const [description, setDescription] = useState(initialDescription);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const trimmedName = name.trim();
  const normalizedSlug = slug.trim().toLowerCase();
  const trimmedDescription = description.trim();

  const isDirty =
    workspace !== null &&
    (trimmedName !== workspace.name ||
      normalizedSlug !== workspace.slug ||
      trimmedDescription !== (workspace.description ?? ""));

  const displayName = trimmedName || initialName;
  const displaySlug = normalizedSlug || initialSlug;
  const liveInitials = getInitials(displayName);
  const showFooter = isDirty || Boolean(savedMsg) || !workspace || !canEdit;

  useEffect(() => {
    if (!savedMsg) return;
    const timer = window.setTimeout(() => setSavedMsg(null), 2800);
    return () => window.clearTimeout(timer);
  }, [savedMsg]);

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleReset() {
    setName(initialName);
    setSlug(initialSlug);
    setDescription(initialDescription);
    setFieldErrors({});
    setError(null);
    setSavedMsg(null);
  }

  async function handleSaveWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !canEdit || saving) return;

    const nextFieldErrors: Record<string, string> = {};
    if (!trimmedName) {
      nextFieldErrors.name = "Workspace name is required.";
    } else if (trimmedName.length > MAX_NAME_LENGTH) {
      nextFieldErrors.name = `Must be ${MAX_NAME_LENGTH} characters or fewer.`;
    }

    if (!normalizedSlug) {
      nextFieldErrors.slug = "Workspace URL is required.";
    } else if (!SLUG_PATTERN.test(normalizedSlug)) {
      nextFieldErrors.slug =
        "Use lowercase letters, numbers, and single hyphens only.";
    } else if (normalizedSlug.length > MAX_SLUG_LENGTH) {
      nextFieldErrors.slug = `Must be ${MAX_SLUG_LENGTH} characters or fewer.`;
    }

    if (trimmedDescription.length > MAX_DESCRIPTION_LENGTH) {
      nextFieldErrors.description = `Must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setSaving(true);
    setError(null);
    setFieldErrors({});
    setSavedMsg(null);

    try {
      const payload: {
        name: string;
        slug?: string;
        description: string | null;
      } = {
        name: trimmedName,
        description: trimmedDescription || null,
      };
      if (normalizedSlug !== workspace.slug) {
        payload.slug = normalizedSlug;
      }

      await workspacesApi.update(workspace.id, payload);
      const me = await authApi.me();
      onAuthChanged(me);
      setName(trimmedName);
      setSlug(normalizedSlug);
      setDescription(trimmedDescription);
      setSavedMsg("Changes saved");
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fieldErrors).length > 0) {
        const mapped: Record<string, string> = {};
        for (const [key, messages] of Object.entries(err.fieldErrors)) {
          if (messages.length > 0) {
            mapped[key] = messages[0];
          }
        }
        setFieldErrors(mapped);
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(`nexus.app/${displaySlug}`);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="space-y-8">
      {/* Minimal Linear-Style Header */}
      <header>
        <h1 className="text-balance text-[22px] font-semibold leading-tight text-[var(--plane-text)]">
          Overview
        </h1>
        <p className="mt-1 text-pretty text-[13px] text-[var(--plane-text-muted)]">
          Manage your workspace settings and preferences.
        </p>
      </header>

      {error && (
        <ErrorBanner compact message={error} onDismiss={() => setError(null)} />
      )}

      {/* Primary Workspace Settings Card (Linear Horizontal Label / Control Rhythm) */}
      <form
        onSubmit={handleSaveWorkspace}
        noValidate
        className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]"
      >
        {/* Logo */}
        <div className="flex items-center justify-between gap-6 px-5 py-3.5">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-[var(--plane-text)]">
              Logo
            </p>
            <p className="mt-0.5 text-pretty text-xs text-[var(--plane-text-muted)]">
              Displayed across the sidebar switcher and invites.
            </p>
          </div>
          <span
            aria-label={`${displayName} workspace icon`}
            className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[var(--plane-elevated)] text-xs font-semibold text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border-strong)]/60"
          >
            {liveInitials}
          </span>
        </div>

        {/* Name */}
        <div className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 sm:pt-1">
            <label
              htmlFor="overview-ws-name"
              className="block text-[13px] font-medium text-[var(--plane-text)]"
            >
              Name
            </label>
            <p className="mt-0.5 text-pretty text-xs text-[var(--plane-text-muted)]">
              The display name of your workspace.
            </p>
          </div>
          <div className="w-full sm:w-[268px] sm:shrink-0">
            {canEdit ? (
              <input
                id="overview-ws-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  clearFieldError("name");
                }}
                maxLength={MAX_NAME_LENGTH}
                required
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={
                  fieldErrors.name ? "overview-ws-name-error" : undefined
                }
                placeholder="Acme Engineering"
                className={`h-8 w-full rounded-md border bg-[var(--plane-canvas)] px-2.5 text-[13px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] transition focus:outline-none focus:ring-2 ${
                  fieldErrors.name
                    ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/15"
                    : "border-[var(--plane-border)] hover:border-[var(--plane-border-strong)] focus:border-[var(--plane-accent)] focus:ring-[var(--plane-accent)]/15"
                }`}
              />
            ) : (
              <p className="flex h-8 items-center text-[13px] text-[var(--plane-text)] sm:justify-end">
                {initialName}
              </p>
            )}
            {fieldErrors.name && (
              <p
                id="overview-ws-name-error"
                className="mt-1 text-xs text-rose-500 dark:text-rose-400"
              >
                {fieldErrors.name}
              </p>
            )}
          </div>
        </div>

        {/* URL */}
        <div className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 sm:pt-1">
            <label
              htmlFor="overview-ws-slug"
              className="block text-[13px] font-medium text-[var(--plane-text)]"
            >
              URL
            </label>
            <p className="mt-0.5 truncate font-mono text-[11.5px] text-[var(--plane-text-muted)]">
              nexus.app/{displaySlug}
            </p>
          </div>
          <div className="w-full sm:w-[268px] sm:shrink-0">
            <div
              className={`flex h-8 w-full items-center rounded-md border bg-[var(--plane-canvas)] pl-2.5 pr-1 transition ${
                fieldErrors.slug
                  ? "border-rose-500/70 focus-within:border-rose-500 focus-within:ring-2 focus-within:ring-rose-500/15"
                  : "border-[var(--plane-border)] hover:border-[var(--plane-border-strong)] focus-within:border-[var(--plane-accent)] focus-within:ring-2 focus-within:ring-[var(--plane-accent)]/15"
              }`}
            >
              <span className="shrink-0 select-none font-mono text-[11.5px] text-[var(--plane-text-muted)]">
                nexus.app/
              </span>
              {canEdit ? (
                <input
                  id="overview-ws-slug"
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    clearFieldError("slug");
                  }}
                  onBlur={() => {
                    const cleaned = slug
                      .trim()
                      .toLowerCase()
                      .replace(/\s+/g, "-");
                    if (cleaned !== slug) {
                      setSlug(cleaned);
                      clearFieldError("slug");
                    }
                  }}
                  maxLength={MAX_SLUG_LENGTH}
                  required
                  spellCheck={false}
                  autoCapitalize="none"
                  aria-invalid={Boolean(fieldErrors.slug)}
                  aria-describedby={
                    fieldErrors.slug ? "overview-ws-slug-error" : undefined
                  }
                  className="h-full min-w-0 flex-1 bg-transparent pr-1 font-mono text-[12px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:outline-none"
                />
              ) : (
                <span className="min-w-0 flex-1 truncate pr-1 font-mono text-[12px] text-[var(--plane-text-secondary)]">
                  {initialSlug}
                </span>
              )}
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                aria-label="Copy workspace URL"
                className="shrink-0 rounded px-1.5 py-0.5 text-[11px] font-medium text-[var(--plane-text-muted)] transition hover:text-[var(--plane-text)]"
              >
                {copiedUrl ? (
                  <span className="inline-flex items-center text-emerald-600 dark:text-emerald-400">
                    <CheckIcon className="size-3.5" />
                  </span>
                ) : (
                  "Copy"
                )}
              </button>
            </div>
            {fieldErrors.slug && (
              <p
                id="overview-ws-slug-error"
                className="mt-1 text-xs text-rose-500 dark:text-rose-400"
              >
                {fieldErrors.slug}
              </p>
            )}
          </div>
        </div>

        {/* Description */}
        <div className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="min-w-0 sm:pt-1">
            <label
              htmlFor="overview-ws-desc"
              className="block text-[13px] font-medium text-[var(--plane-text)]"
            >
              Description
            </label>
            <p className="mt-0.5 text-pretty text-xs text-[var(--plane-text-muted)]">
              Short summary visible to workspace members.
            </p>
          </div>
          <div className="w-full sm:w-[268px] sm:shrink-0">
            {canEdit ? (
              <textarea
                id="overview-ws-desc"
                rows={2}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  clearFieldError("description");
                }}
                maxLength={MAX_DESCRIPTION_LENGTH}
                aria-invalid={Boolean(fieldErrors.description)}
                aria-describedby={
                  fieldErrors.description ? "overview-ws-desc-error" : undefined
                }
                placeholder="Add a description..."
                className={`w-full resize-none rounded-md border bg-[var(--plane-canvas)] px-2.5 py-1.5 text-[13px] leading-relaxed text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] transition focus:outline-none focus:ring-2 ${
                  fieldErrors.description
                    ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/15"
                    : "border-[var(--plane-border)] hover:border-[var(--plane-border-strong)] focus:border-[var(--plane-accent)] focus:ring-[var(--plane-accent)]/15"
                }`}
              />
            ) : (
              <p className="py-1 text-[13px] text-[var(--plane-text-secondary)] sm:text-right">
                {initialDescription || "—"}
              </p>
            )}
            {fieldErrors.description ? (
              <p
                id="overview-ws-desc-error"
                className="mt-1 text-xs text-rose-500 dark:text-rose-400"
              >
                {fieldErrors.description}
              </p>
            ) : (
              canEdit &&
              description.length > 0 && (
                <p className="mt-0.5 text-right text-[11px] tabular-nums text-[var(--plane-text-muted)]">
                  {description.length}/{MAX_DESCRIPTION_LENGTH}
                </p>
              )
            )}
          </div>
        </div>

        {/* Contextual Action Footer — Hidden at rest so the card stays serene */}
        {showFooter && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--plane-sidebar)]/50 px-5 py-2.5">
            <div
              aria-live="polite"
              className="min-w-0 text-xs text-[var(--plane-text-muted)]"
            >
              {savedMsg ? (
                <span
                  role="status"
                  className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400"
                >
                  <CheckIcon className="size-3.5" />
                  <span>{savedMsg}</span>
                </span>
              ) : !workspace ? (
                <span>
                  Sign in to edit workspace details.{" "}
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="font-medium text-[var(--plane-accent-text)] hover:underline"
                  >
                    Sign in
                  </button>
                </span>
              ) : !canEdit ? (
                <span>Only owners and admins can edit workspace details.</span>
              ) : (
                <span className="text-[var(--plane-text-secondary)]">
                  Unsaved changes
                </span>
              )}
            </div>

            {canEdit && isDirty && (
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  disabled={saving}
                  className="inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !trimmedName || !normalizedSlug}
                  className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[var(--plane-accent)] px-3 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving && <SpinnerIcon className="size-3" />}
                  <span>Save</span>
                </button>
              </div>
            )}
          </div>
        )}
      </form>

      {/* Preferences Section */}
      <section className="space-y-2.5">
        <h2 className="text-[13px] font-medium text-[var(--plane-text-secondary)]">
          Preferences
        </h2>
        <div className="overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="min-w-0">
              <p className="text-[13px] font-medium text-[var(--plane-text)]">
                Interface theme
              </p>
              <p className="mt-0.5 text-pretty text-xs text-[var(--plane-text-muted)]">
                Select how Nexus looks on this device.
              </p>
            </div>
            <div
              role="group"
              aria-label="Interface theme"
              className="inline-flex shrink-0 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] p-0.5 text-xs"
            >
              {(["dark", "light"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={theme === mode}
                  onClick={(e) => onSetTheme(mode, e)}
                  className={`h-6.5 rounded-md px-3 font-medium capitalize transition active:scale-[0.97] ${
                    theme === mode
                      ? "bg-[var(--plane-elevated)] text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border-strong)]/60"
                      : "text-[var(--plane-text-muted)] hover:text-[var(--plane-text)]"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Workspace Details Section */}
      <section className="space-y-2.5">
        <h2 className="text-[13px] font-medium text-[var(--plane-text-secondary)]">
          Details
        </h2>
        <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] text-[13px]">
          <button
            type="button"
            onClick={() => onNavigatePage("admin_members")}
            className="group flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition hover:bg-[var(--plane-hover)]"
          >
            <span className="text-[var(--plane-text)]">Members</span>
            <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-[var(--plane-text-muted)]">
              <span>{membersCount}</span>
              <ChevronRightIcon className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--plane-text)]" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage("issue_labels")}
            className="group flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition hover:bg-[var(--plane-hover)]"
          >
            <span className="text-[var(--plane-text)]">Labels</span>
            <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-[var(--plane-text-muted)]">
              <span>{labels.length}</span>
              <ChevronRightIcon className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--plane-text)]" />
            </span>
          </button>

          <div className="flex items-center justify-between gap-4 px-5 py-3">
            <span className="text-[var(--plane-text)]">Issues</span>
            <span className="text-xs tabular-nums text-[var(--plane-text-muted)]">
              {issues.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigatePage("team_primary")}
            className="group flex w-full items-center justify-between gap-4 px-5 py-3 text-left transition hover:bg-[var(--plane-hover)]"
          >
            <span className="text-[var(--plane-text)]">Primary team</span>
            <span className="inline-flex min-w-0 items-center gap-1.5 text-xs text-[var(--plane-text-muted)]">
              <span className="truncate">{teamName}</span>
              <ChevronRightIcon className="size-3.5 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--plane-text)]" />
            </span>
          </button>

          {workspace?.role && (
            <div className="flex items-center justify-between gap-4 px-5 py-3">
              <span className="text-[var(--plane-text)]">Your role</span>
              <span className="text-xs capitalize text-[var(--plane-text-muted)]">
                {workspace.role}
              </span>
            </div>
          )}

          {workspace && (
            <div className="flex items-center justify-between gap-4 px-5 py-3">
              <span className="text-[var(--plane-text)]">Created</span>
              <span className="text-xs tabular-nums text-[var(--plane-text-muted)]">
                {formatShortDate(workspace.created_at)}
              </span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
