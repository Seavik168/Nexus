"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckIcon,
  KeyboardIcon,
  RefreshIcon,
  SettingsIcon,
  ShieldCheckIcon,
  SpinnerIcon,
  XIcon,
} from "@/components/icons/IssueIcons";
import { NexusLogo } from "@/components/icons/NexusLogo";
import { authApi } from "@/lib/api";

export type HelpResourceModalId =
  | "docs"
  | "contact"
  | "shortcuts"
  | "status"
  | "download"
  | "community"
  | "whats_new_hero"
  | "whats_new_teams"
  | "whats_new_docs"
  | "changelog";

/* ------------------------- CRISP MONOCHROME ICONS ------------------------- */

function BookDocIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M3.5 2.75A1.25 1.25 0 0 1 4.75 1.5h7a1 1 0 0 1 1 1v9.75a1 1 0 0 1-1 1h-7A1.25 1.25 0 0 0 3.5 14.5V2.75Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 12.25h9.25M3.5 12.25v1.25a1 1 0 0 0 1 1h7.75"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.25 4.75h4M6.25 7.25h2.75"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ContactChatIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M2.5 7.75c0-2.9 2.46-5.25 5.5-5.25s5.5 2.35 5.5 5.25-2.46 5.25-5.5 5.25c-.86 0-1.67-.19-2.4-.52L2.75 13.5l.74-2.53A5.02 5.02 0 0 1 2.5 7.75Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M5.75 6.75h4.5M5.75 9.1h3"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

function StatusSolidCheckIcon({
  className = "size-4",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6.25" fill="currentColor" />
      <path
        d="m5.5 8.15 1.7 1.7 3.35-3.6"
        stroke="var(--plane-surface)"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DevicesAppIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M7.5 11.25H3.25A1.25 1.25 0 0 1 2 10V4.25A1.25 1.25 0 0 1 3.25 3h7.5A1.25 1.25 0 0 1 12 4.25V5.5M1.5 13h5.75"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="9.25"
        y="6.75"
        width="4.75"
        height="7.25"
        rx="1.15"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M11.25 12.25h.75"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CommunityHashIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.25 2.5v11M9.75 2.5v11M2.5 6.25h11M2.5 9.75h11"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GlobeReleaseIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="5.75" stroke="currentColor" strokeWidth="1.3" />
      <ellipse
        cx="8"
        cy="8"
        rx="2.6"
        ry="5.75"
        transform="rotate(-24 8 8)"
        stroke="currentColor"
        strokeWidth="1.15"
      />
      <ellipse
        cx="8"
        cy="8"
        rx="2.6"
        ry="5.75"
        transform="rotate(36 8 8)"
        stroke="currentColor"
        strokeWidth="1.15"
      />
    </svg>
  );
}

export function HelpQuestionIcon({
  className = "size-3.5",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.35" />
      <path
        d="M6.35 6.25a1.75 1.75 0 0 1 3.3.78c0 1.07-1.65 1.32-1.65 2.22"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="8" cy="11.4" r="0.75" fill="currentColor" />
    </svg>
  );
}

/* --------------------- FLOATING HELP & WHAT'S NEW MENU -------------------- */

interface HelpResourcesPopoverProps {
  open: boolean;
  collapsed: boolean;
  apiOnline: boolean;
  onClose: () => void;
  onOpenModal: (modal: HelpResourceModalId) => void;
  onOpenSettings: () => void;
}

export function HelpResourcesPopover({
  open,
  collapsed,
  apiOnline,
  onClose,
  onOpenModal,
  onOpenSettings,
}: HelpResourcesPopoverProps) {
  if (!open) return null;

  function triggerModal(id: HelpResourceModalId) {
    onClose();
    onOpenModal(id);
  }

  return (
    <div
      role="menu"
      aria-label="Help and What's new"
      className={`nexus-help-popover-in absolute z-50 w-[256px] overflow-hidden rounded-2xl border border-[var(--plane-border-strong)] bg-[var(--plane-surface)] p-1.5 shadow-[0_22px_56px_rgba(0,0,0,0.52)] ${
        collapsed
          ? "bottom-2 left-[calc(100%+8px)]"
          : "bottom-[calc(100%+8px)] left-2.5"
      }`}
    >
      {/* Primary Resource Actions */}
      <div className="space-y-0.5">
        <button
          type="button"
          role="menuitem"
          onClick={() => triggerModal("docs")}
          className="group flex h-8.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-normal text-[var(--plane-text)] transition hover:bg-[var(--plane-hover)]"
        >
          <BookDocIcon className="size-4 shrink-0 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
          <span className="min-w-0 flex-1 truncate">Docs</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => triggerModal("contact")}
          className="group flex h-8.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-normal text-[var(--plane-text)] transition hover:bg-[var(--plane-hover)]"
        >
          <ContactChatIcon className="size-4 shrink-0 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
          <span className="min-w-0 flex-1 truncate">Contact us...</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => triggerModal("shortcuts")}
          className="group flex h-8.5 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-[13px] font-normal text-[var(--plane-text)] transition hover:bg-[var(--plane-hover)]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <KeyboardIcon className="size-4 shrink-0 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
            <span className="truncate">Keyboard shortcuts</span>
          </span>
          <span className="shrink-0 font-mono text-[11.5px] text-[var(--plane-text-muted)]">
            ⌘ /
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => triggerModal("status")}
          className="group flex h-8.5 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-[13px] font-normal text-[var(--plane-text)] transition hover:bg-[var(--plane-hover)]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <StatusSolidCheckIcon
              className={`size-4 shrink-0 transition ${
                apiOnline
                  ? "text-[var(--plane-text-muted)] group-hover:text-emerald-400"
                  : "text-amber-400"
              }`}
            />
            <span className="truncate">Nexus status</span>
          </span>
          {!apiOnline && (
            <span className="size-1.5 shrink-0 rounded-full bg-amber-400" />
          )}
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => triggerModal("download")}
          className="group flex h-8.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-normal text-[var(--plane-text)] transition hover:bg-[var(--plane-hover)]"
        >
          <DevicesAppIcon className="size-4 shrink-0 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
          <span className="min-w-0 flex-1 truncate">Download apps</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpenSettings();
          }}
          className="group flex h-8.5 w-full items-center justify-between gap-2 rounded-lg px-2.5 text-left text-[13px] font-normal text-[var(--plane-text)] transition hover:bg-[var(--plane-hover)]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <SettingsIcon className="size-4 shrink-0 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
            <span className="truncate">Settings</span>
          </span>
          <span className="shrink-0 font-mono text-[11px] text-[var(--plane-text-muted)]">
            G then K
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => triggerModal("community")}
          className="group flex h-8.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-normal text-[var(--plane-text)] transition hover:bg-[var(--plane-hover)]"
        >
          <CommunityHashIcon className="size-4 shrink-0 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
          <span className="min-w-0 flex-1 truncate">Slack community</span>
        </button>
      </div>

      {/* What's New Timeline Section */}
      <div className="mt-2 border-t border-[var(--plane-border)]/70 pt-2">
        <p className="px-2.5 pb-1 text-[11.5px] font-medium text-[var(--plane-text-muted)]">
          What&apos;s new
        </p>

        <button
          type="button"
          role="menuitem"
          onClick={() => triggerModal("whats_new_hero")}
          className="group flex h-8.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-normal text-[var(--plane-text)] transition hover:bg-[var(--plane-hover)]"
        >
          <GlobeReleaseIcon className="size-4 shrink-0 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
          <span className="min-w-0 flex-1 truncate">The new Nexus</span>
        </button>

        {/* Connected 3-Dot Vertical Dashed Timeline */}
        <div className="relative mt-0.5 space-y-0.5">
          {/* Continuous dashed rail joining the 3 dots */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-[17px] bottom-[17px] left-[17.5px] border-l border-dashed border-[var(--plane-border-strong)]"
          />

          {(
            [
              {
                id: "whats_new_teams",
                label: "The place where your team builds",
              },
              {
                id: "whats_new_docs",
                label: "Nexus Documents",
              },
              {
                id: "changelog",
                label: "Full changelog",
              },
            ] as Array<{ id: HelpResourceModalId; label: string }>
          ).map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="menuitem"
              onClick={() => triggerModal(entry.id)}
              className="group relative flex h-8.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] font-normal text-[var(--plane-text)] transition hover:bg-[var(--plane-hover)]"
            >
              <span className="relative z-10 flex size-4 shrink-0 items-center justify-center">
                <span className="size-[6px] rounded-full bg-[var(--plane-text-muted)] transition group-hover:scale-125 group-hover:bg-[var(--plane-text)]" />
              </span>
              <span className="min-w-0 flex-1 truncate">{entry.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* --------------------- INTERACTIVE RESOURCE MODALS ------------------------ */

interface HelpResourcesModalProps {
  modalId: HelpResourceModalId | null;
  apiOnline: boolean;
  workspaceName: string;
  userEmail: string | null;
  onClose: () => void;
  onOpenDocuments: () => void;
  onOpenTeamHome: () => void;
  onOpenProjects: () => void;
}

const SHORTCUT_GROUPS = [
  {
    title: "General & Navigation",
    items: [
      { label: "Open command palette", keys: ["⌘", "K"] },
      { label: "Create new work item", keys: ["C"] },
      { label: "Toggle sidebar collapse", keys: ["["] },
      { label: "Keyboard shortcuts", keys: ["⌘", "/"] },
      { label: "Go to Settings", keys: ["G", "then", "K"] },
      { label: "Close modal or detail", keys: ["Esc"] },
    ],
  },
  {
    title: "Views & Projects",
    items: [
      { label: "Create new project (in Projects)", keys: ["N", "then", "P"] },
      { label: "Create new custom view (in Views)", keys: ["⌥", "V"] },
    ],
  },
  {
    title: "Inbox Triage",
    items: [
      { label: "Next / previous notification", keys: ["J", "/", "K"] },
      { label: "Star as important", keys: ["I"] },
      { label: "Snooze for 1 hour", keys: ["H"] },
      { label: "Mark read / unread", keys: ["U"] },
      { label: "Archive notification", keys: ["E"] },
    ],
  },
];

const CHANGELOG_ITEMS = [
  {
    id: "whats_new_hero",
    version: "v0.5",
    date: "Dec 2026",
    tag: "Release",
    title: "The new Nexus — Signature Sidebar, Account & Security",
    summary:
      "Redesigned workspace shell with branded Nexus sidebar, inline ⌘K search, quick compose, animated Workspace More promotion, single-framed team icons, and tabbed Account & Security sessions.",
  },
  {
    id: "whats_new_teams",
    version: "v0.4",
    date: "Dec 2026",
    tag: "Workspace",
    title: "The place where your team builds",
    summary:
      "Dedicated Workspace Home, Team Home overview with fanned document decks, Projects with List/Board/Timeline modes, and scoped Workspace & Team Views.",
  },
  {
    id: "whats_new_docs",
    version: "v0.3",
    date: "Dec 2026",
    tag: "Documents",
    title: "Nexus Documents & Calm Split-Pane Inbox",
    summary:
      "Collaborative specifications, meeting notes, and decision logs alongside a quiet split-pane Inbox with instant triage shortcuts and live replies.",
  },
  {
    id: "changelog",
    version: "v0.2",
    date: "Dec 2026",
    tag: "Automation",
    title: "Automations, Members Directory & Teams",
    summary:
      "Prompt-driven automation composer with featured playbooks, streamlined workspace Members directory, and customizable sidebar visibility controls.",
  },
];

const MODAL_META: Record<
  HelpResourceModalId,
  { title: string; subtitle: string }
> = {
  docs: {
    title: "Nexus Documentation",
    subtitle: "Guides, architecture references, and workspace manuals",
  },
  contact: {
    title: "Contact Nexus Support",
    subtitle: "Send feedback, report an issue, or ask a question",
  },
  shortcuts: {
    title: "Keyboard Shortcuts",
    subtitle: "Navigate and triage across Nexus without leaving the keyboard",
  },
  status: {
    title: "Nexus System Status",
    subtitle: "Live health telemetry across web, API, and session services",
  },
  download: {
    title: "Download Nexus Apps",
    subtitle: "Run Nexus as a desktop web app, mobile shortcut, or local stack",
  },
  community: {
    title: "Nexus Community",
    subtitle: "Connect with builders, share templates, and track releases",
  },
  whats_new_hero: {
    title: "The new Nexus",
    subtitle: "Highlights from the latest workspace design and workflow update",
  },
  whats_new_teams: {
    title: "The place where your team builds",
    subtitle: "Team Home, Projects, and Views designed for focused execution",
  },
  whats_new_docs: {
    title: "Nexus Documents",
    subtitle: "Specifications, handbooks, and decision logs right beside issues",
  },
  changelog: {
    title: "Full Changelog",
    subtitle: "Every recent milestone shipped across the Nexus workspace",
  },
};

export function HelpResourcesModal(props: HelpResourcesModalProps) {
  if (!props.modalId) return null;
  return <HelpResourcesDialog key={props.modalId} {...props} modalId={props.modalId} />;
}

function HelpResourcesDialog({
  modalId,
  apiOnline,
  workspaceName,
  userEmail,
  onClose,
  onOpenDocuments,
  onOpenTeamHome,
  onOpenProjects,
}: Omit<HelpResourcesModalProps, "modalId"> & { modalId: HelpResourceModalId }) {
  const [contactTopic, setContactTopic] = useState<
    "feedback" | "bug" | "question"
  >("feedback");
  const [contactMessage, setContactMessage] = useState("");
  const [contactSent, setContactSent] = useState(false);

  const [pinging, setPinging] = useState(false);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [pingHealthy, setPingHealthy] = useState<boolean>(apiOnline);
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const runLivePing = useCallback(async () => {
    setPinging(true);
    const start = performance.now();
    try {
      await authApi.me();
      setPingMs(Math.max(1, Math.round(performance.now() - start)));
      setPingHealthy(true);
    } catch {
      setPingMs(null);
      setPingHealthy(false);
    } finally {
      setPinging(false);
    }
  }, []);

  useEffect(() => {
    if (modalId !== "status") return;
    const timer = window.setTimeout(() => {
      void runLivePing();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [modalId, runLivePing]);

  async function handleCopyCli() {
    try {
      await navigator.clipboard.writeText(
        "git clone https://github.com/Seavik168/Nexus.git && cd Nexus && make dev",
      );
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!contactMessage.trim()) return;
    setContactSent(true);
  }

  const meta = MODAL_META[modalId];
  const isWhatsNew =
    modalId === "whats_new_hero" ||
    modalId === "whats_new_teams" ||
    modalId === "whats_new_docs" ||
    modalId === "changelog";

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={meta.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in flex max-h-[86dvh] w-full max-w-[560px] flex-col overflow-hidden rounded-2xl border border-[var(--plane-border-strong)] bg-[var(--plane-surface)] text-[var(--plane-text)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--plane-border)] bg-[var(--plane-sidebar)] px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--plane-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
              <NexusLogo className="size-4" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-balance text-[14px] font-semibold tracking-[-0.01em] text-[var(--plane-text)]">
                {meta.title}
              </h2>
              <p className="truncate text-[11.5px] text-[var(--plane-text-muted)]">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex size-7 shrink-0 items-center justify-center rounded-lg text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5">
          {modalId === "docs" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  {
                    title: "Architecture Guide",
                    desc: "Next.js App Router frontend, Laravel REST API, and SQLite/PostgreSQL schema.",
                    href: "https://github.com/Seavik168/Nexus/blob/main/docs/architecture.md",
                  },
                  {
                    title: "Backend API Reference",
                    desc: "Bearer auth sessions, workspaces, issues, labels, inbox notifications, and comments.",
                    href: "https://github.com/Seavik168/Nexus/blob/main/docs/backend.md",
                  },
                  {
                    title: "Frontend Engineering",
                    desc: "Design tokens, keyboard navigation, views, projects, and motion primitives.",
                    href: "https://github.com/Seavik168/Nexus/blob/main/docs/frontend.md",
                  },
                  {
                    title: "Contributing & Security",
                    desc: "Local setup, PR workflow, linting standards, and security reporting.",
                    href: "https://github.com/Seavik168/Nexus/blob/main/CONTRIBUTING.md",
                  },
                ].map((doc) => (
                  <a
                    key={doc.title}
                    href={doc.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex flex-col justify-between rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75 p-3.5 transition hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-hover)]"
                  >
                    <div>
                      <p className="text-[13px] font-semibold text-[var(--plane-text)] group-hover:text-[var(--plane-accent-text)]">
                        {doc.title}
                      </p>
                      <p className="mt-1 text-pretty text-xs leading-relaxed text-[var(--plane-text-muted)]">
                        {doc.desc}
                      </p>
                    </div>
                    <span className="mt-3 text-[11px] font-medium text-[var(--plane-accent-text)]">
                      Read on GitHub →
                    </span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {modalId === "contact" &&
            (contactSent ? (
              <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-5 text-center">
                <span className="mx-auto flex size-9 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                  <CheckIcon className="size-4" />
                </span>
                <p className="mt-3 text-sm font-semibold text-[var(--plane-text)]">
                  Message captured
                </p>
                <p className="mt-1 text-pretty text-xs text-[var(--plane-text-secondary)]">
                  Thanks for reaching out regarding{" "}
                  <strong className="text-[var(--plane-text)]">
                    {workspaceName}
                  </strong>
                  . You can also post directly in GitHub Discussions for public
                  tracking.
                </p>
                <div className="mt-4 flex items-center justify-center gap-2">
                  <a
                    href="https://github.com/Seavik168/Nexus/discussions"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
                  >
                    Open GitHub Discussions
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setContactSent(false);
                      setContactMessage("");
                    }}
                    className="inline-flex h-8 items-center rounded-lg border border-[var(--plane-border)] px-3 text-xs text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
                  >
                    Send another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)] p-1">
                  {(
                    [
                      { id: "feedback", label: "Feature idea" },
                      { id: "bug", label: "Bug report" },
                      { id: "question", label: "Question" },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setContactTopic(item.id)}
                      className={`h-7.5 rounded-lg text-xs font-medium transition ${
                        contactTopic === item.id
                          ? "bg-[var(--plane-surface)] text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                          : "text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--plane-text-secondary)]">
                    How can we help?
                  </span>
                  <textarea
                    rows={4}
                    required
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Describe your feedback, bug reproduction steps, or question..."
                    className="w-full resize-none rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)] p-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
                  />
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--plane-text-muted)]">
                  <span>
                    Workspace: <strong className="text-[var(--plane-text-secondary)]">{workspaceName}</strong>
                    {userEmail ? ` · ${userEmail}` : ""}
                  </span>
                  <button
                    type="submit"
                    disabled={!contactMessage.trim()}
                    className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-4 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] disabled:opacity-50"
                  >
                    Send message
                  </button>
                </div>
              </form>
            ))}

          {modalId === "shortcuts" && (
            <div className="space-y-4">
              {SHORTCUT_GROUPS.map((group) => (
                <div key={group.title} className="space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--plane-text-muted)]">
                    {group.title}
                  </p>
                  <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75">
                    {group.items.map((row) => (
                      <div
                        key={row.label}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                      >
                        <span className="text-[var(--plane-text-secondary)]">
                          {row.label}
                        </span>
                        <span className="flex shrink-0 items-center gap-1">
                          {row.keys.map((token, idx) =>
                            token === "then" || token === "/" ? (
                              <span
                                key={`${row.label}-${idx}`}
                                className="px-0.5 text-[10.5px] text-[var(--plane-text-muted)]"
                              >
                                {token}
                              </span>
                            ) : (
                              <kbd
                                key={`${row.label}-${idx}`}
                                className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-[var(--plane-border-strong)] bg-[var(--plane-surface)] px-1.5 font-mono text-[10.5px] text-[var(--plane-text)]"
                              >
                                {token}
                              </kbd>
                            ),
                          )}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {modalId === "status" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75 p-4">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                      pingHealthy
                        ? "bg-emerald-500/15 text-emerald-500"
                        : "bg-amber-500/15 text-amber-500"
                    }`}
                  >
                    <ShieldCheckIcon className="size-4.5" />
                  </span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-[var(--plane-text)]">
                      {pingHealthy
                        ? "All systems operational"
                        : "API connection degraded"}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] tabular-nums text-[var(--plane-text-muted)]">
                      {pinging
                        ? "Checking Laravel API latency..."
                        : pingMs !== null
                          ? `API responded in ${pingMs}ms · Workspace "${workspaceName}"`
                          : "Unable to reach backend API endpoint"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={pinging}
                  onClick={() => void runLivePing()}
                  className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-2.5 text-xs font-medium text-[var(--plane-text)] transition hover:border-[var(--plane-border-strong)] disabled:opacity-50"
                >
                  {pinging ? (
                    <SpinnerIcon className="size-3.5" />
                  ) : (
                    <RefreshIcon className="size-3.5 text-[var(--plane-text-muted)]" />
                  )}
                  <span>Re-check</span>
                </button>
              </div>

              <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75 text-xs">
                {[
                  { name: "Nexus Web Application", ok: true },
                  { name: "Laravel REST API (/api/v1)", ok: pingHealthy },
                  { name: "Bearer Auth & Sessions", ok: pingHealthy },
                  { name: "Issues, Labels & Inbox Stream", ok: pingHealthy },
                ].map((svc) => (
                  <div
                    key={svc.name}
                    className="flex items-center justify-between px-3.5 py-2.5"
                  >
                    <span className="font-medium text-[var(--plane-text)]">
                      {svc.name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium ${
                        svc.ok
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          svc.ok ? "bg-emerald-500" : "bg-amber-400"
                        }`}
                      />
                      {svc.ok ? "Operational" : "Degraded"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {modalId === "download" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {[
                  {
                    platform: "Desktop App (PWA)",
                    badge: "macOS · Windows · Linux",
                    desc: "Install directly from Chrome, Edge, or Safari via Add to Dock / Install App for a frameless native window.",
                  },
                  {
                    platform: "Mobile Web App",
                    badge: "iOS · Android",
                    desc: "Responsive touch drawer and quick triage inbox—tap Share → Add to Home Screen on your phone.",
                  },
                ].map((card) => (
                  <div
                    key={card.platform}
                    className="rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75 p-3.5"
                  >
                    <p className="text-[13px] font-semibold text-[var(--plane-text)]">
                      {card.platform}
                    </p>
                    <p className="mt-0.5 font-mono text-[10.5px] text-[var(--plane-accent-text)]">
                      {card.badge}
                    </p>
                    <p className="mt-2 text-pretty text-xs leading-relaxed text-[var(--plane-text-muted)]">
                      {card.desc}
                    </p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[var(--plane-text)]">
                    Self-host / Local Desktop Stack
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleCopyCli()}
                    className="text-[11.5px] font-medium text-[var(--plane-accent-text)] hover:underline"
                  >
                    {copiedCmd ? "Copied" : "Copy command"}
                  </button>
                </div>
                <pre className="mt-2 overflow-x-auto rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-3 py-2 font-mono text-[11px] text-[var(--plane-text-secondary)]">
                  git clone https://github.com/Seavik168/Nexus.git &amp;&amp; cd
                  Nexus &amp;&amp; make dev
                </pre>
              </div>
            </div>
          )}

          {modalId === "community" && (
            <div className="space-y-3">
              {[
                {
                  title: "GitHub Discussions",
                  desc: "Ask questions, share custom workflow templates, and vote on upcoming roadmap ideas.",
                  cta: "Join Discussions",
                  href: "https://github.com/Seavik168/Nexus/discussions",
                },
                {
                  title: "Open Source Repository",
                  desc: "Star Nexus on GitHub, browse Pull Requests, or open a contribution.",
                  cta: "View Repository",
                  href: "https://github.com/Seavik168/Nexus",
                },
                {
                  title: "Issue Tracker & Releases",
                  desc: "Follow release notes, report edge cases, and inspect live CI workflows.",
                  cta: "Browse Issues",
                  href: "https://github.com/Seavik168/Nexus/issues",
                },
              ].map((hub) => (
                <a
                  key={hub.title}
                  href={hub.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75 p-3.5 transition hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-hover)]"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[var(--plane-text)] group-hover:text-[var(--plane-accent-text)]">
                      {hub.title}
                    </p>
                    <p className="mt-0.5 text-pretty text-xs text-[var(--plane-text-muted)]">
                      {hub.desc}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md border border-[var(--plane-border)] bg-[var(--plane-surface)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--plane-text-secondary)] transition group-hover:text-[var(--plane-text)]">
                    {hub.cta}
                  </span>
                </a>
              ))}
            </div>
          )}

          {isWhatsNew && (
            <div className="space-y-4">
              <div className="relative space-y-3 pl-5">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-3 bottom-3 left-[6.5px] border-l border-dashed border-[var(--plane-border-strong)]"
                />
                {CHANGELOG_ITEMS.map((entry) => {
                  const focused =
                    modalId !== "changelog" && entry.id === modalId;
                  return (
                    <div
                      key={entry.id}
                      className={`relative rounded-xl border p-3.5 transition ${
                        focused
                          ? "border-[var(--plane-accent)]/45 bg-[var(--plane-accent-soft)]/40"
                          : "border-[var(--plane-border)] bg-[var(--plane-canvas)]/75"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute top-4 -left-[18.5px] size-2.5 rounded-full ring-2 ring-[var(--plane-surface)] ${
                          focused
                            ? "bg-[var(--plane-accent)]"
                            : "bg-[var(--plane-text-muted)]"
                        }`}
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[var(--plane-elevated)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--plane-text)]">
                          {entry.version}
                        </span>
                        <span className="rounded border border-[var(--plane-border)] px-1.5 py-px text-[10px] font-medium text-[var(--plane-text-secondary)]">
                          {entry.tag}
                        </span>
                        <span className="ml-auto font-mono text-[10.5px] text-[var(--plane-text-muted)]">
                          {entry.date}
                        </span>
                      </div>
                      <h3 className="mt-2 text-[13.5px] font-semibold text-[var(--plane-text)]">
                        {entry.title}
                      </h3>
                      <p className="mt-1 text-pretty text-xs leading-relaxed text-[var(--plane-text-secondary)]">
                        {entry.summary}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Contextual Quick Jumps */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {modalId === "whats_new_docs" && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDocuments();
                    }}
                    className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
                  >
                    Open Nexus Documents
                  </button>
                )}
                {modalId === "whats_new_teams" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenTeamHome();
                      }}
                      className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
                    >
                      Explore Team Home
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenProjects();
                      }}
                      className="inline-flex h-8 items-center rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-3.5 text-xs font-medium text-[var(--plane-text)] transition hover:bg-[var(--plane-elevated)]"
                    >
                      View Projects
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex h-11 shrink-0 items-center justify-end border-t border-[var(--plane-border)] bg-[var(--plane-sidebar)] px-5">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 items-center rounded-md bg-[var(--plane-elevated)] px-3.5 text-xs font-medium text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border-strong)] transition hover:bg-[var(--plane-hover)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
