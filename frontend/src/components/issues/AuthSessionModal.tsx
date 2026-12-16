"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BuildingIcon,
  CheckIcon,
  PlusIcon,
  RefreshIcon,
  ShieldCheckIcon,
  SpinnerIcon,
  UsersGroupIcon,
  XIcon,
} from "@/components/icons/IssueIcons";
import { NexusLogo } from "@/components/icons/NexusLogo";
import { ErrorBanner } from "@/components/ui/StateViews";
import {
  authApi,
  getErrorMessage,
  getFieldErrors,
  workspacesApi,
} from "@/lib/api";
import {
  formatRelativeTime,
  formatShortDate,
  getInitials,
} from "@/lib/issue-meta";
import type {
  AuthMeResponse,
  UserSessionInfo,
  WorkspaceRole,
  WorkspaceSummary,
} from "@/types/auth";

interface AuthSessionModalProps {
  open: boolean;
  authState: AuthMeResponse | null;
  onClose: () => void;
  onAuthChanged: (next: AuthMeResponse | null) => void;
}

type ModalTab = "account" | "sessions";

interface ParsedDevice {
  label: string;
  isMobile: boolean;
}

function parseSessionDevice(session: UserSessionInfo): ParsedDevice {
  const ua = session.user_agent ?? "";
  const isMobile = /iphone|ipad|android|mobile/i.test(ua);

  let browser = "";
  if (/edg\//i.test(ua)) browser = "Edge";
  else if (/chrome|crios/i.test(ua) && !/edg/i.test(ua)) browser = "Chrome";
  else if (/firefox|fxios/i.test(ua)) browser = "Firefox";
  else if (/safari/i.test(ua) && !/chrome/i.test(ua)) browser = "Safari";

  let os = "";
  if (/iphone|ipad/i.test(ua)) os = "iOS";
  else if (/android/i.test(ua)) os = "Android";
  else if (/mac os x|macintosh/i.test(ua)) os = "macOS";
  else if (/windows/i.test(ua)) os = "Windows";
  else if (/linux/i.test(ua)) os = "Linux";

  if (browser && os) {
    return { label: `${browser} on ${os}`, isMobile };
  }
  if (browser) return { label: browser, isMobile };
  if (os) return { label: `${os} browser`, isMobile };

  const cleanName = session.name
    .replace(/^nexus[-_]/i, "Nexus ")
    .replace(/[-_]+/g, " ")
    .trim();
  return {
    label: cleanName
      ? cleanName.charAt(0).toUpperCase() + cleanName.slice(1)
      : "Web session",
    isMobile,
  };
}

function getRoleBadgeClass(role: WorkspaceRole | null): string {
  switch (role) {
    case "owner":
    case "admin":
      return "border-indigo-500/25 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300";
    case "member":
      return "border-[var(--plane-border)] bg-[var(--plane-elevated)] text-[var(--plane-text-secondary)]";
    case "viewer":
      return "border-[var(--plane-border)] bg-transparent text-[var(--plane-text-muted)]";
    default:
      return "border-[var(--plane-border)] bg-[var(--plane-elevated)] text-[var(--plane-text-secondary)]";
  }
}

function LaptopDeviceIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="2.25"
        y="3"
        width="11.5"
        height="8"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M1.5 13h13"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PhoneDeviceIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="4.25"
        y="1.75"
        width="7.5"
        height="12.5"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M7 11.75h2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SignOutIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.25 2.5H4.25A1.75 1.75 0 0 0 2.5 4.25v7.5a1.75 1.75 0 0 0 1.75 1.75h2"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10.5 11.25 13.75 8 10.5 4.75M13.5 8H6.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AuthSessionModal(props: AuthSessionModalProps) {
  if (!props.open) return null;
  return <AuthSessionDialog {...props} />;
}

function AuthSessionDialog({
  authState,
  onClose,
  onAuthChanged,
}: AuthSessionModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>("account");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<{
    message: string;
    details: string[];
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Authenticated management state
  const [sessions, setSessions] = useState<UserSessionInfo[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(Boolean(authState));
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [createWorkspaceOpen, setCreateWorkspaceOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [creatingWorkspace, setCreatingWorkspace] = useState(false);
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const list = await authApi.listSessions(false);
      setSessions(list);
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getFieldErrors(err) });
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!authState) return;
    const controller = new AbortController();
    authApi
      .listSessions(false, controller.signal)
      .then((list) => setSessions(list))
      .catch(() => {
        // Handled when user interacts
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setSessionsLoading(false);
        }
      });
    return () => controller.abort();
  }, [authState]);

  const sortedSessions = useMemo(
    () =>
      [...sessions].sort((a, b) => {
        if (a.is_current && !b.is_current) return -1;
        if (!a.is_current && b.is_current) return 1;
        const ta = a.last_used_at ?? a.created_at;
        const tb = b.last_used_at ?? b.created_at;
        return tb.localeCompare(ta);
      }),
    [sessions],
  );

  async function handleCopyEmail() {
    if (!authState?.user.email) return;
    try {
      await navigator.clipboard.writeText(authState.user.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await authApi.login({
          email: email.trim(),
          password,
          session_name: "nexus-web",
        });
      } else {
        await authApi.register({
          name: name.trim(),
          email: email.trim(),
          password,
          password_confirmation: passwordConfirm,
          session_name: "nexus-web",
        });
      }
      const me = await authApi.me();
      onAuthChanged(me);
      onClose();
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getFieldErrors(err) });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRefreshSession() {
    setError(null);
    setNotice(null);
    setBusyAction("refresh");
    try {
      await authApi.refresh();
      const me = await authApi.me();
      onAuthChanged(me);
      await loadSessions();
      setNotice("Session token rotated and previous token revoked.");
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getFieldErrors(err) });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRevokeSession(sessionId: number, isCurrent: boolean) {
    setError(null);
    setNotice(null);
    setBusyAction(`revoke-${sessionId}`);
    try {
      await authApi.revokeSession(sessionId);
      if (isCurrent) {
        onAuthChanged(null);
        setNotice("Current session revoked.");
      } else {
        await loadSessions();
        setNotice("Device session revoked.");
      }
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getFieldErrors(err) });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleLogout(allDevices: boolean) {
    setError(null);
    setNotice(null);
    setConfirmRevokeAll(false);
    setBusyAction(allDevices ? "logout-all" : "logout");
    try {
      if (allDevices) {
        await authApi.logoutAll();
      } else {
        await authApi.logout();
      }
      onAuthChanged(null);
      setSessions([]);
      setNotice(
        allDevices ? "All active sessions revoked." : "Signed out cleanly.",
      );
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getFieldErrors(err) });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newWorkspaceName.trim();
    if (!trimmed) return;
    setError(null);
    setCreatingWorkspace(true);
    try {
      const created: WorkspaceSummary = await workspacesApi.create({
        name: trimmed,
      });
      const me = await authApi.me();
      onAuthChanged(me);
      setNewWorkspaceName("");
      setCreateWorkspaceOpen(false);
      setNotice(`Workspace "${created.name}" created.`);
    } catch (err) {
      setError({ message: getErrorMessage(err), details: getFieldErrors(err) });
    } finally {
      setCreatingWorkspace(false);
    }
  }

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={authState ? "Account and Security" : "Sign in to Nexus"}
    >
      <div
        className={`animate-modal-in flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-2xl border border-[var(--plane-border-strong)] bg-[var(--plane-surface)] text-[var(--plane-text)] shadow-2xl ${
          authState ? "max-w-[580px]" : "max-w-[440px]"
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="shrink-0 border-b border-[var(--plane-border)] bg-[var(--plane-sidebar)] px-5 pt-4 pb-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[var(--plane-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
                <NexusLogo className="size-4" />
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-balance text-[14px] font-semibold tracking-[-0.01em] text-[var(--plane-text)]">
                  {authState ? "Account & Security" : "Sign in to Nexus"}
                </h2>
                <p className="truncate text-[11.5px] text-[var(--plane-text-muted)]">
                  {authState
                    ? "Manage your profile, workspaces, and signed-in devices"
                    : "Access your workspaces and issue streams"}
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

          {/* Authenticated Segmented Tab Navigation */}
          {authState && (
            <div
              role="tablist"
              aria-label="Account sections"
              className="mt-3.5 grid grid-cols-2 gap-1 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "account"}
                onClick={() => setActiveTab("account")}
                className={`inline-flex h-7.5 items-center justify-center gap-2 rounded-lg text-xs font-medium transition ${
                  activeTab === "account"
                    ? "bg-[var(--plane-surface)] text-[var(--plane-text)] shadow-xs ring-1 ring-inset ring-[var(--plane-border)]"
                    : "text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
                }`}
              >
                <BuildingIcon className="size-3.5 text-[var(--plane-text-muted)]" />
                <span>Account &amp; Workspaces</span>
                <span className="rounded bg-[var(--plane-elevated)] px-1.5 py-px font-mono text-[10px] tabular-nums text-[var(--plane-text-muted)]">
                  {authState.workspaces.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "sessions"}
                onClick={() => setActiveTab("sessions")}
                className={`inline-flex h-7.5 items-center justify-center gap-2 rounded-lg text-xs font-medium transition ${
                  activeTab === "sessions"
                    ? "bg-[var(--plane-surface)] text-[var(--plane-text)] shadow-xs ring-1 ring-inset ring-[var(--plane-border)]"
                    : "text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
                }`}
              >
                <ShieldCheckIcon className="size-3.5 text-[var(--plane-text-muted)]" />
                <span>Sessions &amp; Security</span>
                <span className="rounded bg-[var(--plane-elevated)] px-1.5 py-px font-mono text-[10px] tabular-nums text-[var(--plane-text-muted)]">
                  {sessionsLoading ? "·" : sessions.length}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Content Body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          {error && (
            <ErrorBanner
              compact
              message={error.message}
              details={error.details}
              onDismiss={() => setError(null)}
            />
          )}

          {notice && (
            <div
              role="status"
              className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300"
            >
              <span className="flex items-center gap-2">
                <CheckIcon className="size-3.5 shrink-0" />
                <span>{notice}</span>
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss message"
                className="rounded p-0.5 opacity-70 transition hover:opacity-100"
              >
                <XIcon className="size-3" />
              </button>
            </div>
          )}

          {!authState ? (
            /* -------------------- UNAUTHENTICATED VIEW -------------------- */
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                  }}
                  className={`h-8 rounded-lg text-xs font-medium transition ${
                    mode === "login"
                      ? "bg-[var(--plane-surface)] text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                      : "text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
                  }`}
                >
                  Log in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError(null);
                  }}
                  className={`h-8 rounded-lg text-xs font-medium transition ${
                    mode === "register"
                      ? "bg-[var(--plane-surface)] text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                      : "text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
                  }`}
                >
                  Create account
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3">
                {mode === "register" && (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[var(--plane-text-secondary)]">
                      Full name
                    </span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Ada Lovelace"
                      className="h-9 w-full rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
                    />
                  </label>
                )}

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--plane-text-secondary)]">
                    Email address
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="seavik@nexus.dev"
                    className="h-9 w-full rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--plane-text-secondary)]">
                    Password
                  </span>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={mode === "register" ? 8 : 1}
                    placeholder="••••••••"
                    className="h-9 w-full rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
                  />
                </label>

                {mode === "register" && (
                  <label className="block space-y-1.5">
                    <span className="text-xs font-medium text-[var(--plane-text-secondary)]">
                      Confirm password
                    </span>
                    <input
                      type="password"
                      value={passwordConfirm}
                      onChange={(e) => setPasswordConfirm(e.target.value)}
                      required
                      minLength={8}
                      placeholder="••••••••"
                      className="h-9 w-full rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
                    />
                  </label>
                )}

                <div className="flex items-center justify-between pt-2">
                  {mode === "login" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setEmail("seavik@nexus.dev");
                        setPassword("password");
                      }}
                      className="text-xs font-medium text-[var(--plane-accent-text)] transition hover:underline"
                    >
                      Fill demo credentials
                    </button>
                  ) : (
                    <span className="text-[11.5px] text-[var(--plane-text-muted)]">
                      Minimum 8 characters
                    </span>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-[var(--plane-accent)] px-4 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] disabled:opacity-60"
                  >
                    {submitting && <SpinnerIcon className="size-3.5" />}
                    <span>
                      {mode === "login" ? "Sign in" : "Create account"}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          ) : activeTab === "account" ? (
            /* ----------------- TAB 1: ACCOUNT & WORKSPACES ----------------- */
            <div className="space-y-5">
              {/* Signed-In Identity Inset Card */}
              <div className="rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--plane-accent-soft)] text-sm font-semibold text-[var(--plane-accent-text)] ring-1 ring-inset ring-[var(--plane-accent)]/25">
                      {getInitials(authState.user.name)}
                      <span
                        aria-hidden="true"
                        className="absolute right-0 bottom-0 size-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--plane-canvas)]"
                      />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[14px] font-semibold text-[var(--plane-text)]">
                          {authState.user.name}
                        </p>
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-px text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                          Online
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[var(--plane-text-secondary)]">
                        {authState.user.email}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleCopyEmail()}
                    className="inline-flex h-7 items-center gap-1.5 rounded-md border border-[var(--plane-border)] bg-[var(--plane-surface)] px-2.5 text-[11.5px] font-medium text-[var(--plane-text-secondary)] transition hover:border-[var(--plane-border-strong)] hover:text-[var(--plane-text)]"
                  >
                    {copiedEmail ? (
                      <>
                        <CheckIcon className="size-3 text-emerald-500" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <span>Copy email</span>
                    )}
                  </button>
                </div>

                {/* Compact Session Meta Strip */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--plane-border)]/70 pt-3 text-[11.5px] text-[var(--plane-text-muted)]">
                  <span>
                    Current session:{" "}
                    <strong className="font-medium text-[var(--plane-text-secondary)]">
                      {parseSessionDevice(authState.session).label}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("sessions")}
                    className="font-medium text-[var(--plane-accent-text)] hover:underline"
                  >
                    Manage devices ({sessionsLoading ? "…" : sessions.length})
                  </button>
                </div>
              </div>

              {/* Workspaces Directory */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--plane-text-muted)]">
                      Workspaces
                    </h3>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--plane-text-muted)]">
                      {authState.workspaces.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setCreateWorkspaceOpen((prev) => !prev)}
                    className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                  >
                    <PlusIcon className="size-3.5" />
                    <span>New workspace</span>
                  </button>
                </div>

                {/* Expandable Create Workspace Form */}
                {createWorkspaceOpen && (
                  <form
                    onSubmit={handleCreateWorkspace}
                    className="animate-modal-in flex items-center gap-2 rounded-xl border border-[var(--plane-border-strong)] bg-[var(--plane-canvas)] p-2"
                  >
                    <input
                      type="text"
                      value={newWorkspaceName}
                      onChange={(e) => setNewWorkspaceName(e.target.value)}
                      autoFocus
                      placeholder="Workspace name (e.g. Acme Product)"
                      aria-label="New workspace name"
                      className="h-8 min-w-0 flex-1 rounded-lg bg-transparent px-2 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setCreateWorkspaceOpen(false);
                        setNewWorkspaceName("");
                      }}
                      className="inline-flex h-7.5 items-center rounded-md px-2.5 text-xs text-[var(--plane-text-muted)] transition hover:text-[var(--plane-text)]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={creatingWorkspace || !newWorkspaceName.trim()}
                      className="inline-flex h-7.5 items-center gap-1.5 rounded-lg bg-[var(--plane-accent)] px-3 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] disabled:opacity-50"
                    >
                      {creatingWorkspace && <SpinnerIcon className="size-3" />}
                      <span>Create</span>
                    </button>
                  </form>
                )}

                {authState.workspaces.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--plane-border)] bg-[var(--plane-canvas)]/50 px-4 py-8 text-center">
                    <p className="text-xs font-medium text-[var(--plane-text-secondary)]">
                      No workspaces yet
                    </p>
                    <p className="mt-1 text-[11.5px] text-[var(--plane-text-muted)]">
                      Create a workspace to organize teams, issues, and
                      projects.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75">
                    {authState.workspaces.map((ws, idx) => (
                      <div
                        key={ws.id}
                        className="flex items-center justify-between gap-3 px-3.5 py-3 transition hover:bg-[var(--plane-hover)]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold ${
                              idx === 0
                                ? "bg-[var(--plane-accent)] text-white"
                                : "border border-[var(--plane-border-strong)] bg-[var(--plane-surface)] text-[var(--plane-text)]"
                            }`}
                          >
                            {getInitials(ws.name)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-[13px] font-medium text-[var(--plane-text)]">
                                {ws.name}
                              </span>
                              {idx === 0 && (
                                <span className="shrink-0 rounded bg-[var(--plane-accent-soft)] px-1.5 py-px text-[10px] font-medium text-[var(--plane-accent-text)]">
                                  Active
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--plane-text-muted)]">
                              <span className="font-mono">/{ws.slug}</span>
                              {typeof ws.members_count === "number" && (
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <span>·</span>
                                  <UsersGroupIcon className="size-3" />
                                  {ws.members_count}{" "}
                                  {ws.members_count === 1
                                    ? "member"
                                    : "members"}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${getRoleBadgeClass(ws.role)}`}
                        >
                          {ws.role ?? "member"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* ----------------- TAB 2: SESSIONS & SECURITY ------------------ */
            <div className="space-y-4">
              {/* Security Controls Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75 px-3.5 py-3">
                <div>
                  <p className="text-[12.5px] font-medium text-[var(--plane-text)]">
                    Active device sessions
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-[var(--plane-text-muted)]">
                    Rotate your bearer token or revoke unfamiliar devices
                    instantly.
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleRefreshSession()}
                    className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-2.5 text-xs font-medium text-[var(--plane-text)] transition hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-elevated)] disabled:opacity-50"
                  >
                    <RefreshIcon
                      className={`size-3.5 text-[var(--plane-text-muted)] ${busyAction === "refresh" ? "animate-spin text-[var(--plane-accent-text)]" : ""}`}
                    />
                    <span>Rotate token</span>
                  </button>

                  {confirmRevokeAll ? (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() => void handleLogout(true)}
                        className="inline-flex h-7.5 items-center rounded-lg bg-rose-600 px-2.5 text-xs font-medium text-white transition hover:bg-rose-500 disabled:opacity-50"
                      >
                        Confirm all
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmRevokeAll(false)}
                        className="inline-flex h-7.5 items-center rounded-lg border border-[var(--plane-border)] px-2 text-xs text-[var(--plane-text-secondary)]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={busyAction !== null || sessions.length === 0}
                      onClick={() => setConfirmRevokeAll(true)}
                      className="inline-flex h-7.5 items-center rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 text-xs font-medium text-rose-600 transition hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
                    >
                      Revoke all
                    </button>
                  )}
                </div>
              </div>

              {/* Sessions Inset Card */}
              {sessionsLoading ? (
                <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75">
                  {[0, 1].map((idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 px-3.5 py-3.5"
                    >
                      <div className="size-8 animate-pulse rounded-lg bg-[var(--plane-elevated)]" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-36 animate-pulse rounded bg-[var(--plane-elevated)]" />
                        <div className="h-2.5 w-48 animate-pulse rounded bg-[var(--plane-elevated)]" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : sortedSessions.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--plane-border)] px-4 py-8 text-center text-xs text-[var(--plane-text-muted)]">
                  No active device sessions found.
                </div>
              ) : (
                <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75">
                  {sortedSessions.map((session) => {
                    const device = parseSessionDevice(session);
                    const isRevoking = busyAction === `revoke-${session.id}`;
                    return (
                      <div
                        key={session.id}
                        className="group flex items-center justify-between gap-3 px-3.5 py-3 transition hover:bg-[var(--plane-hover)]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-lg border ${
                              session.is_current
                                ? "border-[var(--plane-accent)]/35 bg-[var(--plane-accent-soft)] text-[var(--plane-accent-text)]"
                                : "border-[var(--plane-border)] bg-[var(--plane-surface)] text-[var(--plane-text-muted)]"
                            }`}
                          >
                            {device.isMobile ? (
                              <PhoneDeviceIcon className="size-4" />
                            ) : (
                              <LaptopDeviceIcon className="size-4" />
                            )}
                          </span>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="truncate text-[13px] font-medium text-[var(--plane-text)]">
                                {device.label}
                              </span>
                              {session.is_current && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-px text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                                  <span className="size-1.5 rounded-full bg-emerald-500" />
                                  Current device
                                </span>
                              )}
                            </div>

                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--plane-text-muted)]">
                              <span>
                                {session.is_current
                                  ? "Active now"
                                  : `Last used ${formatRelativeTime(session.last_used_at ?? session.created_at)}`}
                              </span>
                              {session.ip_address && (
                                <>
                                  <span>·</span>
                                  <span className="font-mono tabular-nums">
                                    {session.ip_address}
                                  </span>
                                </>
                              )}
                              {session.expires_at && (
                                <>
                                  <span>·</span>
                                  <span className="tabular-nums">
                                    Expires{" "}
                                    {formatShortDate(session.expires_at)}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busyAction !== null}
                          onClick={() =>
                            void handleRevokeSession(
                              session.id,
                              session.is_current,
                            )
                          }
                          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-transparent px-2.5 text-[11.5px] font-medium text-[var(--plane-text-secondary)] transition hover:border-rose-500/30 hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50"
                        >
                          {isRevoking && <SpinnerIcon className="size-3" />}
                          <span>
                            {session.is_current ? "Sign out" : "Revoke"}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Fixed Modal Footer (Authenticated) */}
        {authState && (
          <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-[var(--plane-border)] bg-[var(--plane-sidebar)] px-5">
            <span className="hidden items-center gap-1.5 text-[11.5px] text-[var(--plane-text-muted)] sm:inline-flex">
              <ShieldCheckIcon className="size-3.5 text-emerald-500" />
              <span>Protected bearer session</span>
            </span>

            <div className="ml-auto flex items-center gap-2">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleLogout(false)}
                className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-3 text-xs font-medium text-[var(--plane-text-secondary)] transition hover:border-rose-500/35 hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50"
              >
                <SignOutIcon className="size-3.5" />
                <span>Sign out</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-7.5 items-center rounded-lg bg-[var(--plane-elevated)] px-3.5 text-xs font-medium text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border-strong)] transition hover:bg-[var(--plane-hover)]"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
