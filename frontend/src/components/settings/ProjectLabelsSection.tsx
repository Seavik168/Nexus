"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckIcon,
  ChevronRightIcon,
  EditIcon,
  FilterSlidersIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  XIcon,
} from "@/components/icons/IssueIcons";
import { LABEL_COLOR_PRESETS } from "@/lib/issue-meta";

interface ProjectLabelGroup {
  id: string;
  name: string;
  color: string;
  description: string | null;
  createdAt: string;
}

interface ProjectLabelItem {
  id: string;
  name: string;
  color: string;
  description: string | null;
  groupId: string | null;
  createdAt: string;
}

interface ProjectLabelsStore {
  groups: ProjectLabelGroup[];
  labels: ProjectLabelItem[];
}

type FilterScope = "all" | "grouped" | "ungrouped" | `group:${string}`;
type SortMode = "name" | "newest";

const STORAGE_KEY_PREFIX = "nexus-project-labels-v1";
const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;
const MAX_NAME_LENGTH = 64;
const MAX_DESCRIPTION_LENGTH = 255;

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

/* ---------- Linear-Style Isometric Empty Labels Illustration -------------- */

function EmptyLabelsIllustration() {
  return (
    <svg
      viewBox="0 0 132 104"
      fill="none"
      aria-hidden="true"
      className="h-[88px] w-[112px] text-[var(--plane-text)]"
    >
      {/* Tilted dashed orbital ring */}
      <ellipse
        cx="66"
        cy="52"
        rx="48"
        ry="29"
        transform="rotate(-11 66 52)"
        stroke="currentColor"
        strokeOpacity="0.48"
        strokeWidth="1.2"
        strokeDasharray="3.2 3.2"
      />

      {/* Four isometric wireframe discs */}
      {[
        { x: 54, y: 40 },
        { x: 76, y: 37 },
        { x: 57, y: 58 },
        { x: 79, y: 55 },
      ].map((disc, idx) => (
        <g key={idx} transform={`translate(${disc.x}, ${disc.y})`}>
          {/* Lower rim */}
          <path
            d="M-9 2v3.5c0 3 4 5.4 9 5.4s9-2.4 9-5.4V2"
            fill="var(--plane-canvas)"
            fillOpacity="0.85"
            stroke="currentColor"
            strokeOpacity="0.58"
            strokeWidth="1.2"
          />
          {/* Top face */}
          <ellipse
            cx="0"
            cy="2"
            rx="9"
            ry="5.2"
            fill="var(--plane-canvas)"
            stroke="currentColor"
            strokeOpacity="0.72"
            strokeWidth="1.2"
          />
        </g>
      ))}
    </svg>
  );
}

function FunnelFilterIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M2.5 4h11M4.5 8h7M6.5 12h3"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
    </svg>
  );
}

/* --------------------- MAIN PROJECT LABELS SECTION ------------------------ */

export function ProjectLabelsSection({
  workspaceId,
}: {
  workspaceId: number | null;
}) {
  const storageKey = `${STORAGE_KEY_PREFIX}:${workspaceId ?? "default"}`;
  const [store, setStore] = useState<ProjectLabelsStore>({
    groups: [],
    labels: [],
  });
  const hydratedRef = useRef(false);

  // Filters & display
  const [search, setSearch] = useState("");
  const [filterScope, setFilterScope] = useState<FilterScope>("all");
  const [sortMode, setSortMode] = useState<SortMode>("name");
  const [showDescriptions, setShowDescriptions] = useState(true);
  const [showEmptyGroups, setShowEmptyGroups] = useState(true);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [displayMenuOpen, setDisplayMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Modal dialog state
  const [labelDialog, setLabelDialog] = useState<{
    mode: "create" | "edit";
    editingId?: string;
    defaultGroupId?: string | null;
  } | null>(null);
  const [groupDialog, setGroupDialog] = useState<{
    mode: "create" | "edit";
    editingId?: string;
  } | null>(null);

  const filterMenuRef = useRef<HTMLDivElement | null>(null);
  const displayMenuRef = useRef<HTMLDivElement | null>(null);

  // Hydrate from localStorage safely
  useEffect(() => {
    hydratedRef.current = false;
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ProjectLabelsStore>;
          setStore({
            groups: Array.isArray(parsed.groups) ? parsed.groups : [],
            labels: Array.isArray(parsed.labels) ? parsed.labels : [],
          });
        } else {
          setStore({ groups: [], labels: [] });
        }
      } catch {
        setStore({ groups: [], labels: [] });
      }
      hydratedRef.current = true;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [storageKey]);

  function persist(next: ProjectLabelsStore) {
    setStore(next);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore storage quota / access errors
    }
  }

  // Close menus on outside click / Escape
  useEffect(() => {
    if (!filterMenuOpen && !displayMenuOpen) return;
    function onPointerDown(e: MouseEvent) {
      const target = e.target as Node;
      if (
        filterMenuOpen &&
        filterMenuRef.current &&
        !filterMenuRef.current.contains(target)
      ) {
        setFilterMenuOpen(false);
      }
      if (
        displayMenuOpen &&
        displayMenuRef.current &&
        !displayMenuRef.current.contains(target)
      ) {
        setDisplayMenuOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setFilterMenuOpen(false);
        setDisplayMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [filterMenuOpen, displayMenuOpen]);

  useEffect(() => {
    if (!statusMsg) return;
    const timer = window.setTimeout(() => setStatusMsg(null), 2600);
    return () => window.clearTimeout(timer);
  }, [statusMsg]);

  const sortedGroups = useMemo(() => {
    const items = [...store.groups];
    if (sortMode === "name") {
      items.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return items;
  }, [store.groups, sortMode]);

  const filteredLabels = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = store.labels.filter((label) => {
      if (filterScope === "grouped" && !label.groupId) return false;
      if (filterScope === "ungrouped" && label.groupId) return false;
      if (
        filterScope.startsWith("group:") &&
        label.groupId !== filterScope.slice(6)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        label.name.toLowerCase().includes(q) ||
        (label.description?.toLowerCase().includes(q) ?? false)
      );
    });

    if (sortMode === "name") {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
    return list;
  }, [store.labels, search, filterScope, sortMode]);

  const visibleGroups = useMemo(() => {
    if (filterScope === "ungrouped") return [];
    const q = search.trim().toLowerCase();
    return sortedGroups.filter((group) => {
      if (
        filterScope.startsWith("group:") &&
        group.id !== filterScope.slice(6)
      ) {
        return false;
      }
      const groupLabels = filteredLabels.filter((l) => l.groupId === group.id);
      if (groupLabels.length > 0) return true;
      if (!showEmptyGroups) return false;
      if (!q) return true;
      return group.name.toLowerCase().includes(q);
    });
  }, [sortedGroups, filteredLabels, filterScope, search, showEmptyGroups]);

  const ungroupedLabels = useMemo(
    () =>
      filteredLabels.filter(
        (label) =>
          !label.groupId || !store.groups.some((g) => g.id === label.groupId),
      ),
    [filteredLabels, store.groups],
  );

  const hasActiveFilter = search.trim().length > 0 || filterScope !== "all";
  const hasVisibleContent =
    visibleGroups.length > 0 || ungroupedLabels.length > 0;

  function handleSaveLabel(data: {
    name: string;
    color: string;
    description: string | null;
    groupId: string | null;
  }) {
    if (!labelDialog) return;
    if (labelDialog.mode === "edit" && labelDialog.editingId) {
      const nextLabels = store.labels.map((item) =>
        item.id === labelDialog.editingId ? { ...item, ...data } : item,
      );
      persist({ ...store, labels: nextLabels });
      setStatusMsg(`Updated "${data.name}"`);
    } else {
      const created: ProjectLabelItem = {
        id: createId("plbl"),
        ...data,
        createdAt: new Date().toISOString(),
      };
      persist({ ...store, labels: [...store.labels, created] });
      setStatusMsg(`Created "${data.name}"`);
    }
    setLabelDialog(null);
  }

  function handleSaveGroup(data: {
    name: string;
    color: string;
    description: string | null;
  }) {
    if (!groupDialog) return;
    if (groupDialog.mode === "edit" && groupDialog.editingId) {
      const nextGroups = store.groups.map((item) =>
        item.id === groupDialog.editingId ? { ...item, ...data } : item,
      );
      persist({ ...store, groups: nextGroups });
      setStatusMsg(`Updated group "${data.name}"`);
    } else {
      const created: ProjectLabelGroup = {
        id: createId("pgrp"),
        ...data,
        createdAt: new Date().toISOString(),
      };
      persist({ ...store, groups: [...store.groups, created] });
      setStatusMsg(`Created group "${data.name}"`);
    }
    setGroupDialog(null);
  }

  function handleDeleteLabel(label: ProjectLabelItem) {
    persist({
      ...store,
      labels: store.labels.filter((item) => item.id !== label.id),
    });
    setConfirmDeleteKey(null);
    setStatusMsg(`Deleted "${label.name}"`);
  }

  function handleDeleteGroup(group: ProjectLabelGroup) {
    persist({
      groups: store.groups.filter((item) => item.id !== group.id),
      labels: store.labels.map((item) =>
        item.groupId === group.id ? { ...item, groupId: null } : item,
      ),
    });
    if (filterScope === `group:${group.id}`) {
      setFilterScope("all");
    }
    setConfirmDeleteKey(null);
    setStatusMsg(`Deleted group "${group.name}"`);
  }

  const editingLabel =
    labelDialog?.mode === "edit" && labelDialog.editingId
      ? store.labels.find((l) => l.id === labelDialog.editingId) ?? null
      : null;

  const editingGroup =
    groupDialog?.mode === "edit" && groupDialog.editingId
      ? store.groups.find((g) => g.id === groupDialog.editingId) ?? null
      : null;

  return (
    <div className="flex min-h-full w-full flex-col">
      {/* Top Linear Header Bar with Edge-to-Edge Hairline */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-4 border-b border-[var(--plane-border)]/70 px-6 py-6 sm:px-9">
        <h1 className="text-balance text-[22px] font-semibold leading-tight text-[var(--plane-text)]">
          Project labels
        </h1>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setGroupDialog({ mode: "create" })}
            className="inline-flex h-8 items-center rounded-full bg-[var(--plane-elevated)] px-3.5 text-[12.5px] font-medium text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)] transition hover:bg-[var(--plane-hover)] hover:ring-[var(--plane-border-strong)] active:scale-[0.98]"
          >
            New group
          </button>
          <button
            type="button"
            onClick={() =>
              setLabelDialog({
                mode: "create",
                defaultGroupId: filterScope.startsWith("group:")
                  ? filterScope.slice(6)
                  : null,
              })
            }
            className="inline-flex h-8 items-center rounded-full bg-[var(--plane-accent)] px-3.5 text-[12.5px] font-medium text-white transition hover:bg-[var(--plane-accent-hover)] active:scale-[0.98]"
          >
            New label
          </button>
        </div>
      </header>

      {/* Borderless Filter & Display Toolbar */}
      <div className="flex shrink-0 items-center justify-between gap-3 px-6 py-3 sm:px-9">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <SearchIcon className="size-3.5 shrink-0 text-[var(--plane-text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by name..."
            aria-label="Filter project labels by name"
            className="h-7 min-w-0 flex-1 bg-transparent text-[13px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear filter"
              className="rounded p-0.5 text-[var(--plane-text-muted)] transition hover:text-[var(--plane-text)]"
            >
              <XIcon className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {statusMsg && (
            <span
              role="status"
              aria-live="polite"
              className="mr-2 hidden items-center gap-1 text-xs font-medium text-emerald-600 sm:inline-flex dark:text-emerald-400"
            >
              <CheckIcon className="size-3.5" />
              <span>{statusMsg}</span>
            </span>
          )}

          {/* Filter Menu */}
          <div className="relative" ref={filterMenuRef}>
            <button
              type="button"
              onClick={() => {
                setFilterMenuOpen((prev) => !prev);
                setDisplayMenuOpen(false);
              }}
              aria-label="Filter labels"
              aria-expanded={filterMenuOpen}
              aria-haspopup="menu"
              title="Filter"
              className={`relative inline-flex size-7 items-center justify-center rounded-full transition ${
                filterMenuOpen || filterScope !== "all"
                  ? "bg-[var(--plane-elevated)] text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                  : "text-[var(--plane-text-muted)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
              }`}
            >
              <FunnelFilterIcon className="size-3.5" />
              {filterScope !== "all" && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1 size-1.5 rounded-full bg-[var(--plane-accent)]"
                />
              )}
            </button>

            {filterMenuOpen && (
              <div
                role="menu"
                className="animate-modal-in absolute top-full right-0 z-30 mt-1.5 w-48 overflow-hidden rounded-xl border border-[var(--plane-border-strong)]/70 bg-[var(--plane-surface)] p-1 shadow-xl"
              >
                {(
                  [
                    { id: "all", label: "All labels" },
                    { id: "grouped", label: "Grouped" },
                    { id: "ungrouped", label: "Ungrouped" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={filterScope === opt.id}
                    onClick={() => {
                      setFilterScope(opt.id);
                      setFilterMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                  >
                    <span>{opt.label}</span>
                    {filterScope === opt.id && (
                      <CheckIcon className="size-3.5 text-[var(--plane-accent-text)]" />
                    )}
                  </button>
                ))}

                {sortedGroups.length > 0 && (
                  <>
                    <div className="my-1 border-t border-[var(--plane-border)]/70" />
                    <p className="px-2.5 py-1 text-[10.5px] font-medium text-[var(--plane-text-muted)]">
                      Groups
                    </p>
                    {sortedGroups.map((group) => {
                      const scopeId: FilterScope = `group:${group.id}`;
                      return (
                        <button
                          key={group.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={filterScope === scopeId}
                          onClick={() => {
                            setFilterScope(scopeId);
                            setFilterMenuOpen(false);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className="size-2 shrink-0 rounded-full"
                              style={{ backgroundColor: group.color }}
                            />
                            <span className="truncate">{group.name}</span>
                          </span>
                          {filterScope === scopeId && (
                            <CheckIcon className="size-3.5 shrink-0 text-[var(--plane-accent-text)]" />
                          )}
                        </button>
                      );
                    })}
                  </>
                )}
              </div>
            )}
          </div>

          {/* Display Options Menu */}
          <div className="relative" ref={displayMenuRef}>
            <button
              type="button"
              onClick={() => {
                setDisplayMenuOpen((prev) => !prev);
                setFilterMenuOpen(false);
              }}
              aria-label="Display options"
              aria-expanded={displayMenuOpen}
              aria-haspopup="menu"
              title="Display options"
              className={`inline-flex size-7 items-center justify-center rounded-full transition ${
                displayMenuOpen
                  ? "bg-[var(--plane-elevated)] text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                  : "text-[var(--plane-text-muted)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
              }`}
            >
              <FilterSlidersIcon className="size-3.5" />
            </button>

            {displayMenuOpen && (
              <div
                role="menu"
                className="animate-modal-in absolute top-full right-0 z-30 mt-1.5 w-52 overflow-hidden rounded-xl border border-[var(--plane-border-strong)]/70 bg-[var(--plane-surface)] p-1 shadow-xl"
              >
                <p className="px-2.5 py-1 text-[10.5px] font-medium text-[var(--plane-text-muted)]">
                  Sort by
                </p>
                {(
                  [
                    { id: "name", label: "Name (A–Z)" },
                    { id: "newest", label: "Newest first" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={sortMode === opt.id}
                    onClick={() => setSortMode(opt.id)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                  >
                    <span>{opt.label}</span>
                    {sortMode === opt.id && (
                      <CheckIcon className="size-3.5 text-[var(--plane-accent-text)]" />
                    )}
                  </button>
                ))}

                <div className="my-1 border-t border-[var(--plane-border)]/70" />
                <p className="px-2.5 py-1 text-[10.5px] font-medium text-[var(--plane-text-muted)]">
                  Display
                </p>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={showDescriptions}
                  onClick={() => setShowDescriptions((prev) => !prev)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                >
                  <span>Show descriptions</span>
                  {showDescriptions && (
                    <CheckIcon className="size-3.5 text-[var(--plane-accent-text)]" />
                  )}
                </button>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={showEmptyGroups}
                  onClick={() => setShowEmptyGroups((prev) => !prev)}
                  className="flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                >
                  <span>Show empty groups</span>
                  {showEmptyGroups && (
                    <CheckIcon className="size-3.5 text-[var(--plane-accent-text)]" />
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Area: Serene Centered Empty State OR Clean List */}
      {!hasVisibleContent ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
          <EmptyLabelsIllustration />
          <p className="mt-4 text-[13px] font-medium text-[var(--plane-text-muted)]">
            No labels found
          </p>
          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setFilterScope("all");
              }}
              className="mt-3 text-xs font-medium text-[var(--plane-accent-text)] transition hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="flex-1 px-6 pt-2 pb-12 sm:px-9">
          <div className="divide-y divide-[var(--plane-border)]/60 border-t border-[var(--plane-border)]/60">
            {/* Groups and their nested labels */}
            {visibleGroups.map((group) => {
              const groupLabels = filteredLabels.filter(
                (l) => l.groupId === group.id,
              );
              const isCollapsed = Boolean(collapsedGroups[group.id]);
              const confirming = confirmDeleteKey === `group:${group.id}`;

              return (
                <div key={group.id}>
                  <div className="group flex items-center justify-between gap-3 py-2.5 transition hover:bg-[var(--plane-hover)]/60">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedGroups((prev) => ({
                          ...prev,
                          [group.id]: !prev[group.id],
                        }))
                      }
                      aria-expanded={!isCollapsed}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <ChevronRightIcon
                        className={`size-3.5 shrink-0 text-[var(--plane-text-muted)] transition-transform duration-150 ${
                          isCollapsed ? "rotate-0" : "rotate-90"
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: group.color }}
                      />
                      <span className="truncate text-[13px] font-medium text-[var(--plane-text)]">
                        {group.name}
                      </span>
                      <span className="shrink-0 text-[11.5px] tabular-nums text-[var(--plane-text-muted)]">
                        {groupLabels.length}
                      </span>
                      {showDescriptions && group.description && (
                        <span className="hidden truncate text-xs text-[var(--plane-text-muted)] sm:inline">
                          · {group.description}
                        </span>
                      )}
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      {confirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            className="h-6.5 rounded px-2 text-[11px] font-medium text-[var(--plane-text-secondary)] hover:bg-[var(--plane-elevated)] hover:text-[var(--plane-text)]"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGroup(group)}
                            className="h-6.5 rounded bg-rose-600 px-2 text-[11px] font-medium text-white hover:bg-rose-500"
                          >
                            Delete
                          </button>
                        </>
                      ) : (
                        <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
                          <button
                            type="button"
                            onClick={() =>
                              setLabelDialog({
                                mode: "create",
                                defaultGroupId: group.id,
                              })
                            }
                            aria-label={`Add label to ${group.name}`}
                            title="Add label"
                            className="inline-flex size-6.5 items-center justify-center rounded-md text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-elevated)] hover:text-[var(--plane-text)]"
                          >
                            <PlusIcon className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setGroupDialog({
                                mode: "edit",
                                editingId: group.id,
                              })
                            }
                            aria-label={`Edit group ${group.name}`}
                            title="Edit group"
                            className="inline-flex size-6.5 items-center justify-center rounded-md text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-elevated)] hover:text-[var(--plane-text)]"
                          >
                            <EditIcon className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDeleteKey(`group:${group.id}`)
                            }
                            aria-label={`Delete group ${group.name}`}
                            title="Delete group"
                            className="inline-flex size-6.5 items-center justify-center rounded-md text-[var(--plane-text-muted)] transition hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <TrashIcon className="size-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {!isCollapsed && groupLabels.length > 0 && (
                    <div className="divide-y divide-[var(--plane-border)]/45 border-t border-[var(--plane-border)]/45">
                      {groupLabels.map((label) => (
                        <ProjectLabelRow
                          key={label.id}
                          label={label}
                          indented
                          showDescription={showDescriptions}
                          confirming={confirmDeleteKey === `label:${label.id}`}
                          onEdit={() =>
                            setLabelDialog({
                              mode: "edit",
                              editingId: label.id,
                            })
                          }
                          onRequestDelete={() =>
                            setConfirmDeleteKey(`label:${label.id}`)
                          }
                          onCancelDelete={() => setConfirmDeleteKey(null)}
                          onConfirmDelete={() => handleDeleteLabel(label)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Ungrouped labels */}
            {ungroupedLabels.map((label) => (
              <ProjectLabelRow
                key={label.id}
                label={label}
                indented={false}
                showDescription={showDescriptions}
                confirming={confirmDeleteKey === `label:${label.id}`}
                onEdit={() =>
                  setLabelDialog({ mode: "edit", editingId: label.id })
                }
                onRequestDelete={() =>
                  setConfirmDeleteKey(`label:${label.id}`)
                }
                onCancelDelete={() => setConfirmDeleteKey(null)}
                onConfirmDelete={() => handleDeleteLabel(label)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Label Create / Edit Dialog */}
      {labelDialog && (
        <LabelEditorDialog
          title={labelDialog.mode === "edit" ? "Edit project label" : "New project label"}
          submitLabel={labelDialog.mode === "edit" ? "Save changes" : "Create label"}
          initialName={editingLabel?.name ?? ""}
          initialColor={editingLabel?.color ?? LABEL_COLOR_PRESETS[0]}
          initialDescription={editingLabel?.description ?? ""}
          initialGroupId={
            labelDialog.mode === "edit"
              ? editingLabel?.groupId ?? null
              : labelDialog.defaultGroupId ?? null
          }
          groups={sortedGroups}
          existingNames={store.labels
            .filter((l) => l.id !== labelDialog.editingId)
            .map((l) => l.name.toLowerCase())}
          onClose={() => setLabelDialog(null)}
          onSubmit={handleSaveLabel}
        />
      )}

      {/* Group Create / Edit Dialog */}
      {groupDialog && (
        <LabelEditorDialog
          title={groupDialog.mode === "edit" ? "Edit label group" : "New label group"}
          submitLabel={groupDialog.mode === "edit" ? "Save changes" : "Create group"}
          initialName={editingGroup?.name ?? ""}
          initialColor={editingGroup?.color ?? LABEL_COLOR_PRESETS[6]}
          initialDescription={editingGroup?.description ?? ""}
          initialGroupId={null}
          groups={[]}
          isGroup
          existingNames={store.groups
            .filter((g) => g.id !== groupDialog.editingId)
            .map((g) => g.name.toLowerCase())}
          onClose={() => setGroupDialog(null)}
          onSubmit={(data) =>
            handleSaveGroup({
              name: data.name,
              color: data.color,
              description: data.description,
            })
          }
        />
      )}
    </div>
  );
}

/* ----------------------------- LABEL ROW ---------------------------------- */

function ProjectLabelRow({
  label,
  indented,
  showDescription,
  confirming,
  onEdit,
  onRequestDelete,
  onCancelDelete,
  onConfirmDelete,
}: {
  label: ProjectLabelItem;
  indented: boolean;
  showDescription: boolean;
  confirming: boolean;
  onEdit: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}) {
  return (
    <div
      className={`group flex items-center justify-between gap-3 py-2.5 transition hover:bg-[var(--plane-hover)]/60 ${
        indented ? "pl-6" : ""
      }`}
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <span
          aria-hidden="true"
          className="size-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: label.color }}
        />
        <span className="truncate text-[13px] font-medium text-[var(--plane-text)]">
          {label.name}
        </span>
        {showDescription && label.description && (
          <span className="hidden truncate text-xs text-[var(--plane-text-muted)] sm:inline">
            {label.description}
          </span>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1">
        {confirming ? (
          <>
            <button
              type="button"
              onClick={onCancelDelete}
              className="h-6.5 rounded px-2 text-[11px] font-medium text-[var(--plane-text-secondary)] hover:bg-[var(--plane-elevated)] hover:text-[var(--plane-text)]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onConfirmDelete}
              className="h-6.5 rounded bg-rose-600 px-2 text-[11px] font-medium text-white hover:bg-rose-500"
            >
              Delete
            </button>
          </>
        ) : (
          <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit label ${label.name}`}
              title="Edit"
              className="inline-flex size-6.5 items-center justify-center rounded-md text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-elevated)] hover:text-[var(--plane-text)]"
            >
              <EditIcon className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={onRequestDelete}
              aria-label={`Delete label ${label.name}`}
              title="Delete"
              className="inline-flex size-6.5 items-center justify-center rounded-md text-[var(--plane-text-muted)] transition hover:bg-rose-500/10 hover:text-rose-500"
            >
              <TrashIcon className="size-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------- CREATE / EDIT DIALOG --------------------------- */

function LabelEditorDialog({
  title,
  submitLabel,
  initialName,
  initialColor,
  initialDescription,
  initialGroupId,
  groups,
  isGroup = false,
  existingNames,
  onClose,
  onSubmit,
}: {
  title: string;
  submitLabel: string;
  initialName: string;
  initialColor: string;
  initialDescription: string;
  initialGroupId: string | null;
  groups: ProjectLabelGroup[];
  isGroup?: boolean;
  existingNames: string[];
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    color: string;
    description: string | null;
    groupId: string | null;
  }) => void;
}) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [color, setColor] = useState(initialColor);
  const [hexInput, setHexInput] = useState(initialColor);
  const [groupId, setGroupId] = useState<string>(initialGroupId ?? "");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validHex = HEX_COLOR_PATTERN.test(hexInput.trim())
    ? hexInput.trim().toLowerCase()
    : color;

  function clearError(field: string) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleSelectColor(nextColor: string) {
    setColor(nextColor);
    setHexInput(nextColor);
    clearError("color");
  }

  function handleHexChange(raw: string) {
    const cleaned = raw.replace(/[^#0-9A-Fa-f]/g, "");
    if (!cleaned) {
      setHexInput("");
      clearError("color");
      return;
    }
    const normalized = cleaned.startsWith("#")
      ? `#${cleaned.slice(1).replace(/#/g, "")}`
      : `#${cleaned.replace(/#/g, "")}`;
    const next = normalized.slice(0, 7);
    setHexInput(next);
    if (HEX_COLOR_PATTERN.test(next)) {
      setColor(next.toLowerCase());
      clearError("color");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDesc = description.trim();
    const trimmedHex = hexInput.trim().toLowerCase();

    const errors: Record<string, string> = {};
    if (!trimmedName) {
      errors.name = isGroup
        ? "Group name is required."
        : "Label name is required.";
    } else if (trimmedName.length > MAX_NAME_LENGTH) {
      errors.name = `Must be ${MAX_NAME_LENGTH} characters or fewer.`;
    } else if (existingNames.includes(trimmedName.toLowerCase())) {
      errors.name = isGroup
        ? "A group with this name already exists."
        : "A label with this name already exists.";
    }

    if (!HEX_COLOR_PATTERN.test(trimmedHex)) {
      errors.color = "Enter a valid 6-digit hex color (e.g. #6366f1).";
    }

    if (trimmedDesc.length > MAX_DESCRIPTION_LENGTH) {
      errors.description = `Must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    onSubmit({
      name: trimmedName,
      color: trimmedHex,
      description: trimmedDesc || null,
      groupId: isGroup ? null : groupId || null,
    });
  }

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-label-dialog-title"
        onSubmit={handleSubmit}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose();
          }
        }}
        noValidate
        className="animate-modal-in w-full max-w-[440px] divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border-strong)]/70 bg-[var(--plane-surface)] shadow-2xl"
      >
        {/* Dialog Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <h2
              id="project-label-dialog-title"
              className="text-[14px] font-semibold text-[var(--plane-text)]"
            >
              {title}
            </h2>
            <span className="inline-flex max-w-[160px] items-center gap-1.5 rounded-full border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2 py-0.5 text-[11px] font-medium text-[var(--plane-text-secondary)]">
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: validHex }}
              />
              <span className="truncate">{name.trim() || "Preview"}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex size-6.5 items-center justify-center rounded-md text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
          >
            <XIcon className="size-3.5" />
          </button>
        </div>

        {/* Fields */}
        <div className="space-y-4 p-5">
          <div className="space-y-1.5">
            <label
              htmlFor="plbl-name"
              className="block text-[12px] font-medium text-[var(--plane-text-secondary)]"
            >
              Name
            </label>
            <input
              id="plbl-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearError("name");
              }}
              maxLength={MAX_NAME_LENGTH}
              autoFocus
              required
              placeholder={isGroup ? "Roadmap" : "Q1 Milestone"}
              className={`h-8.5 w-full rounded-md border bg-[var(--plane-canvas)] px-2.5 text-[13px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] transition focus:outline-none focus:ring-2 ${
                fieldErrors.name
                  ? "border-rose-500/70 focus:border-rose-500 focus:ring-rose-500/15"
                  : "border-[var(--plane-border)] hover:border-[var(--plane-border-strong)] focus:border-[var(--plane-accent)] focus:ring-[var(--plane-accent)]/15"
              }`}
            />
            {fieldErrors.name && (
              <p className="text-xs text-rose-500 dark:text-rose-400">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor="plbl-desc"
                className="block text-[12px] font-medium text-[var(--plane-text-secondary)]"
              >
                Description
              </label>
              <span className="text-[11px] text-[var(--plane-text-muted)]">
                Optional
              </span>
            </div>
            <input
              id="plbl-desc"
              type="text"
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                clearError("description");
              }}
              maxLength={MAX_DESCRIPTION_LENGTH}
              placeholder={
                isGroup
                  ? "Describe how labels in this group are used"
                  : "Short note on when to apply this label"
              }
              className="h-8.5 w-full rounded-md border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2.5 text-[13px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] transition hover:border-[var(--plane-border-strong)] focus:border-[var(--plane-accent)] focus:ring-2 focus:ring-[var(--plane-accent)]/15 focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="text-xs text-rose-500 dark:text-rose-400">
                {fieldErrors.description}
              </p>
            )}
          </div>

          {!isGroup && groups.length > 0 && (
            <div className="space-y-1.5">
              <label
                htmlFor="plbl-group"
                className="block text-[12px] font-medium text-[var(--plane-text-secondary)]"
              >
                Group
              </label>
              <select
                id="plbl-group"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="h-8.5 w-full rounded-md border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2.5 text-[13px] text-[var(--plane-text)] transition hover:border-[var(--plane-border-strong)] focus:border-[var(--plane-accent)] focus:ring-2 focus:ring-[var(--plane-accent)]/15 focus:outline-none"
              >
                <option value="">No group</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="plbl-hex"
              className="block text-[12px] font-medium text-[var(--plane-text-secondary)]"
            >
              Color
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                {LABEL_COLOR_PRESETS.map((preset) => {
                  const selected =
                    validHex.toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleSelectColor(preset)}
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
                className={`flex h-7.5 w-[104px] items-center gap-2 rounded-md border bg-[var(--plane-canvas)] px-2 transition ${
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
                    onChange={(e) => handleSelectColor(e.target.value)}
                    aria-label="Pick custom color"
                    className="absolute inset-0 cursor-pointer opacity-0"
                  />
                </label>
                <input
                  id="plbl-hex"
                  type="text"
                  value={hexInput}
                  onChange={(e) => handleHexChange(e.target.value)}
                  onBlur={() => {
                    if (!hexInput.trim()) setHexInput(color);
                  }}
                  placeholder="#6366f1"
                  spellCheck={false}
                  autoCapitalize="none"
                  maxLength={7}
                  className="min-w-0 flex-1 bg-transparent font-mono text-[11.5px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:outline-none"
                />
              </div>
            </div>
            {fieldErrors.color && (
              <p className="text-xs text-rose-500 dark:text-rose-400">
                {fieldErrors.color}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 bg-[var(--plane-sidebar)]/50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7.5 items-center rounded-full px-3 text-xs font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="inline-flex h-7.5 items-center rounded-full bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
