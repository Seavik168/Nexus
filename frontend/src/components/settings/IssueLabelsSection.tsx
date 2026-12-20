"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CheckIcon,
  PlusIcon,
  SearchIcon,
  SpinnerIcon,
  XIcon,
} from "@/components/icons/IssueIcons";
import { ErrorBanner } from "@/components/ui/StateViews";
import { ApiError, getErrorMessage, labelsApi } from "@/lib/api";
import { LABEL_COLOR_PRESETS } from "@/lib/issue-meta";
import type { IssueLabel } from "@/types/issue";

interface IssueLabelsSectionProps {
  labels: IssueLabel[];
  onLabelsChanged: () => Promise<void>;
}

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;
const MAX_NAME_LENGTH = 64;
const MAX_DESCRIPTION_LENGTH = 255;

export function IssueLabelsSection({
  labels,
  onLabelsChanged,
}: IssueLabelsSectionProps) {
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState<string>(LABEL_COLOR_PRESETS[0]);
  const [hexInput, setHexInput] = useState<string>(LABEL_COLOR_PRESETS[0]);
  const [creating, setCreating] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const visibleLabels = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return labels;
    return labels.filter(
      (label) =>
        label.name.toLowerCase().includes(q) ||
        (label.description?.toLowerCase().includes(q) ?? false),
    );
  }, [labels, search]);

  const validHex = HEX_COLOR_PATTERN.test(hexInput.trim())
    ? hexInput.trim().toLowerCase()
    : color;

  useEffect(() => {
    if (!statusMsg) return;
    const timer = window.setTimeout(() => setStatusMsg(null), 2800);
    return () => window.clearTimeout(timer);
  }, [statusMsg]);

  function clearFieldError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function resetCreateForm() {
    setName("");
    setDescription("");
    setColor(LABEL_COLOR_PRESETS[0]);
    setHexInput(LABEL_COLOR_PRESETS[0]);
    setFieldErrors({});
    setError(null);
  }

  function openCreateForm() {
    setError(null);
    setStatusMsg(null);
    setConfirmDeleteId(null);
    setCreateOpen(true);
  }

  function closeCreateForm() {
    setCreateOpen(false);
    resetCreateForm();
  }

  function handleSelectPreset(preset: string) {
    setColor(preset);
    setHexInput(preset);
    clearFieldError("color");
  }

  function handleHexChange(raw: string) {
    const cleaned = raw.replace(/[^#0-9A-Fa-f]/g, "");
    if (!cleaned) {
      setHexInput("");
      clearFieldError("color");
      return;
    }
    const normalized = cleaned.startsWith("#")
      ? `#${cleaned.slice(1).replace(/#/g, "")}`
      : `#${cleaned.replace(/#/g, "")}`;
    const next = normalized.slice(0, 7);
    setHexInput(next);
    if (HEX_COLOR_PATTERN.test(next)) {
      setColor(next.toLowerCase());
      clearFieldError("color");
    }
  }

  async function handleCreateLabel(e: React.FormEvent) {
    e.preventDefault();
    if (creating) return;

    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const trimmedHex = hexInput.trim().toLowerCase();

    const nextFieldErrors: Record<string, string> = {};
    if (!trimmedName) {
      nextFieldErrors.name = "Label name is required.";
    } else if (trimmedName.length > MAX_NAME_LENGTH) {
      nextFieldErrors.name = `Must be ${MAX_NAME_LENGTH} characters or fewer.`;
    } else if (
      labels.some((l) => l.name.toLowerCase() === trimmedName.toLowerCase())
    ) {
      nextFieldErrors.name = "A label with this name already exists.";
    }

    if (!HEX_COLOR_PATTERN.test(trimmedHex)) {
      nextFieldErrors.color = "Enter a valid 6-digit hex color (e.g. #6366f1).";
    }

    if (trimmedDesc.length > MAX_DESCRIPTION_LENGTH) {
      nextFieldErrors.description = `Must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
    }

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors);
      return;
    }

    setError(null);
    setFieldErrors({});
    setCreating(true);
    try {
      await labelsApi.create({
        name: trimmedName,
        color: trimmedHex,
        description: trimmedDesc || null,
      });
      await onLabelsChanged();
      setCreateOpen(false);
      resetCreateForm();
      setStatusMsg(`Created "${trimmedName}"`);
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
      setCreating(false);
    }
  }

  async function handleDelete(label: IssueLabel) {
    setError(null);
    setDeletingId(label.id);
    try {
      await labelsApi.remove(label.id);
      setConfirmDeleteId(null);
      await onLabelsChanged();
      setStatusMsg(`Deleted "${label.name}"`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-7">
      {/* Header — Aligned with Settings Overview */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-balance text-[22px] font-semibold leading-tight text-[var(--plane-text)]">
            Issue labels
          </h1>
          <p className="mt-1 text-pretty text-[13px] text-[var(--plane-text-muted)]">
            Categorize and filter work items across teams and projects.
          </p>
        </div>

        {!createOpen && (
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-[var(--plane-accent)] px-3 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] active:scale-[0.98]"
          >
            <PlusIcon className="size-3.5" />
            <span>New label</span>
          </button>
        )}
      </header>

      {error && (
        <ErrorBanner compact message={error} onDismiss={() => setError(null)} />
      )}

      {/* Create Label Card */}
      {createOpen && (
        <form
          onSubmit={handleCreateLabel}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              closeCreateForm();
            }
          }}
          noValidate
          className="animate-modal-in divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]"
        >
          <div className="space-y-4 p-5">
            {/* Form Heading + Live Pill Preview */}
            <div className="flex items-center justify-between gap-3">
              <p className="text-[13px] font-medium text-[var(--plane-text)]">
                New label
              </p>
              <span className="inline-flex max-w-[200px] items-center gap-1.5 rounded-full border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2.5 py-0.5 text-xs font-medium text-[var(--plane-text)]">
                <span
                  aria-hidden="true"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: validHex }}
                />
                <span className="truncate">
                  {name.trim() || "Label preview"}
                </span>
              </span>
            </div>

            {/* Name + Description */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="new-label-name"
                  className="block text-[12px] font-medium text-[var(--plane-text-secondary)]"
                >
                  Name
                </label>
                <input
                  id="new-label-name"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError("name");
                  }}
                  maxLength={MAX_NAME_LENGTH}
                  autoFocus
                  required
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={
                    fieldErrors.name ? "new-label-name-error" : undefined
                  }
                  placeholder="Performance"
                  className={`h-8 w-full rounded-md border bg-[var(--plane-canvas)] px-2.5 text-[13px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] transition focus:outline-none focus:ring-2 ${
                    fieldErrors.name
                      ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/15"
                      : "border-[var(--plane-border)] hover:border-[var(--plane-border-strong)] focus:border-[var(--plane-accent)] focus:ring-[var(--plane-accent)]/15"
                  }`}
                />
                {fieldErrors.name && (
                  <p
                    id="new-label-name-error"
                    className="text-xs text-rose-500 dark:text-rose-400"
                  >
                    {fieldErrors.name}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="new-label-desc"
                    className="block text-[12px] font-medium text-[var(--plane-text-secondary)]"
                  >
                    Description
                  </label>
                  <span className="text-[11px] text-[var(--plane-text-muted)]">
                    Optional
                  </span>
                </div>
                <input
                  id="new-label-desc"
                  type="text"
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    clearFieldError("description");
                  }}
                  maxLength={MAX_DESCRIPTION_LENGTH}
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={
                    fieldErrors.description ? "new-label-desc-error" : undefined
                  }
                  placeholder="Short note on when to use this label"
                  className={`h-8 w-full rounded-md border bg-[var(--plane-canvas)] px-2.5 text-[13px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] transition focus:outline-none focus:ring-2 ${
                    fieldErrors.description
                      ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/15"
                      : "border-[var(--plane-border)] hover:border-[var(--plane-border-strong)] focus:border-[var(--plane-accent)] focus:ring-[var(--plane-accent)]/15"
                  }`}
                />
                {fieldErrors.description && (
                  <p
                    id="new-label-desc-error"
                    className="text-xs text-rose-500 dark:text-rose-400"
                  >
                    {fieldErrors.description}
                  </p>
                )}
              </div>
            </div>

            {/* Color Picker Row */}
            <div className="space-y-1.5">
              <label
                htmlFor="new-label-hex"
                className="block text-[12px] font-medium text-[var(--plane-text-secondary)]"
              >
                Color
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  {LABEL_COLOR_PRESETS.map((preset) => {
                    const selected = validHex.toLowerCase() === preset.toLowerCase();
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleSelectPreset(preset)}
                        aria-label={`Select color ${preset}`}
                        aria-pressed={selected}
                        className={`flex size-5 items-center justify-center rounded-full transition hover:scale-110 active:scale-95 ${
                          selected
                            ? "ring-2 ring-[var(--plane-text)]/70 ring-offset-2 ring-offset-[var(--plane-surface)]"
                            : "opacity-80 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: preset }}
                      >
                        {selected && (
                          <CheckIcon className="size-3 text-white drop-shadow-xs" />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div
                  className={`flex h-7.5 w-[108px] items-center gap-2 rounded-md border bg-[var(--plane-canvas)] px-2 transition ${
                    fieldErrors.color
                      ? "border-rose-500/70 focus-within:border-rose-500 focus-within:ring-2 focus-within:ring-rose-500/15"
                      : "border-[var(--plane-border)] hover:border-[var(--plane-border-strong)] focus-within:border-[var(--plane-accent)] focus-within:ring-2 focus-within:ring-[var(--plane-accent)]/15"
                  }`}
                >
                  <label
                    className="relative flex size-4 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full ring-1 ring-inset ring-black/15"
                    style={{ backgroundColor: validHex }}
                    title="Pick custom color"
                  >
                    <input
                      type="color"
                      value={validHex}
                      onChange={(e) => handleSelectPreset(e.target.value)}
                      aria-label="Pick custom color"
                      className="absolute inset-0 cursor-pointer opacity-0"
                    />
                  </label>
                  <input
                    id="new-label-hex"
                    type="text"
                    value={hexInput}
                    onChange={(e) => handleHexChange(e.target.value)}
                    onBlur={() => {
                      if (!hexInput.trim()) {
                        setHexInput(color);
                      }
                    }}
                    placeholder="#6366f1"
                    spellCheck={false}
                    autoCapitalize="none"
                    maxLength={7}
                    aria-invalid={Boolean(fieldErrors.color)}
                    aria-describedby={
                      fieldErrors.color ? "new-label-color-error" : undefined
                    }
                    className="min-w-0 flex-1 bg-transparent font-mono text-[11.5px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:outline-none"
                  />
                </div>
              </div>
              {fieldErrors.color && (
                <p
                  id="new-label-color-error"
                  className="text-xs text-rose-500 dark:text-rose-400"
                >
                  {fieldErrors.color}
                </p>
              )}
            </div>
          </div>

          {/* Form Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--plane-sidebar)]/50 px-5 py-2.5">
            <p className="text-[11.5px] text-[var(--plane-text-muted)]">
              Press <kbd className="font-mono text-[10.5px]">Esc</kbd> to
              cancel
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={closeCreateForm}
                disabled={creating}
                className="inline-flex h-7 items-center rounded-md px-2.5 text-xs font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating || !name.trim()}
                className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[var(--plane-accent)] px-3 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {creating && <SpinnerIcon className="size-3" />}
                <span>Create label</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Toolbar & Status */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full max-w-[260px]">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-[var(--plane-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter labels..."
              aria-label="Filter labels"
              className="h-8 w-full rounded-md border border-[var(--plane-border)] bg-[var(--plane-surface)] pr-7 pl-8 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] transition hover:border-[var(--plane-border-strong)] focus:border-[var(--plane-accent)] focus:ring-2 focus:ring-[var(--plane-accent)]/15 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear label filter"
                className="absolute top-1/2 right-2 -translate-y-1/2 text-[var(--plane-text-muted)] transition hover:text-[var(--plane-text)]"
              >
                <XIcon className="size-3" />
              </button>
            )}
          </div>

          <div
            aria-live="polite"
            className="flex items-center gap-3 text-xs text-[var(--plane-text-muted)]"
          >
            {statusMsg && (
              <span
                role="status"
                className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400"
              >
                <CheckIcon className="size-3.5" />
                <span>{statusMsg}</span>
              </span>
            )}
            <span className="tabular-nums">
              {search.trim()
                ? `${visibleLabels.length} of ${labels.length}`
                : `${labels.length} ${labels.length === 1 ? "label" : "labels"}`}
            </span>
          </div>
        </div>

        {/* Clean Labels Table Card */}
        <div className="overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
          {visibleLabels.length > 0 && (
            <div className="grid grid-cols-[1fr_auto_auto] items-center gap-3 border-b border-[var(--plane-border)]/70 px-4 py-2 text-[11px] font-medium text-[var(--plane-text-muted)] sm:gap-4">
              <span>Name</span>
              <span className="w-12 text-right sm:w-20">Issues</span>
              <span className="w-24 text-right sm:w-28" aria-hidden="true" />
            </div>
          )}

          {visibleLabels.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <p className="text-[13px] font-medium text-[var(--plane-text)]">
                {search.trim()
                  ? "No matching labels"
                  : "No labels created yet"}
              </p>
              <p className="mt-1 max-w-xs text-pretty text-xs text-[var(--plane-text-muted)]">
                {search.trim()
                  ? `No labels match "${search.trim()}".`
                  : "Create labels to organize and filter issues across your workspace."}
              </p>
              <div className="mt-4">
                {search.trim() ? (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="inline-flex h-8 items-center rounded-md border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs font-medium text-[var(--plane-text)] transition hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-hover)]"
                  >
                    Clear filter
                  </button>
                ) : (
                  !createOpen && (
                    <button
                      type="button"
                      onClick={openCreateForm}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--plane-accent)] px-3 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
                    >
                      <PlusIcon className="size-3.5" />
                      <span>Create label</span>
                    </button>
                  )
                )}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[var(--plane-border)]/60">
              {visibleLabels.map((label) => {
                const isDeleting = deletingId === label.id;
                const confirming = confirmDeleteId === label.id;
                const count =
                  typeof label.issues_count === "number"
                    ? label.issues_count
                    : null;

                return (
                  <div
                    key={label.id}
                    className="group grid grid-cols-[1fr_auto_auto] items-center gap-3 px-4 py-2.5 transition hover:bg-[var(--plane-hover)] sm:gap-4"
                  >
                    {/* Name + Description */}
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: label.color }}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-[var(--plane-text)]">
                          {label.name}
                        </p>
                        {label.description && (
                          <p className="truncate text-xs text-[var(--plane-text-muted)]">
                            {label.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Issue Usage Count */}
                    <span className="w-12 text-right text-xs tabular-nums text-[var(--plane-text-muted)] sm:w-20">
                      {count === null || count === 0 ? "—" : count}
                    </span>

                    {/* Quiet Hover-Revealed Row Action */}
                    <div className="flex w-24 items-center justify-end gap-1 sm:w-28">
                      {confirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            disabled={isDeleting}
                            className="h-6.5 rounded px-2 text-[11px] font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-elevated)] hover:text-[var(--plane-text)] disabled:opacity-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDelete(label)}
                            className="inline-flex h-6.5 items-center gap-1 rounded bg-rose-600 px-2 text-[11px] font-medium text-white transition hover:bg-rose-500 disabled:opacity-50"
                          >
                            {isDeleting && <SpinnerIcon className="size-2.5" />}
                            <span>Delete</span>
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(label.id)}
                          className="h-6.5 rounded px-2 text-xs text-[var(--plane-text-muted)] transition hover:bg-rose-500/10 hover:text-rose-500 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus:opacity-100"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
