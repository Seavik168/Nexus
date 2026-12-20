"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeftIcon,
  MenuIcon,
  PlusIcon,
  SearchIcon,
  SpinnerIcon,
  TeamIdentityBadge,
  XIcon,
} from "@/components/icons/IssueIcons";
import {
  SETTINGS_NAV_GROUPS,
  SETTINGS_OVERVIEW_ITEM,
  type SettingsPageId,
} from "@/components/settings/settings-nav";
import { SettingsFeaturePages } from "@/components/settings/SettingsFeaturePages";
import { WorkspaceOverviewSection } from "@/components/settings/WorkspaceOverviewSection";
import { ErrorBanner } from "@/components/ui/StateViews";
import {
  API_BASE_URL,
  authApi,
  getErrorMessage,
  getFieldErrors,
  labelsApi,
  workspacesApi,
} from "@/lib/api";
import {
  formatRelativeTime,
  formatShortDate,
  getInitials,
  LABEL_COLOR_PRESETS,
} from "@/lib/issue-meta";
import type { PlaneTheme, ThemeTransitionOrigin } from "@/lib/use-plane-theme";
import type {
  AuthMeResponse,
  UserSessionInfo,
  WorkspaceMemberInfo,
  WorkspaceRole,
  WorkspaceSummary,
} from "@/types/auth";
import type { IssueLabel, IssueSummary, TeamMember } from "@/types/issue";

export type SettingsTab = "general" | "members" | "labels" | "security";

interface ProjectSettingsViewProps {
  defaultTab?: SettingsTab;
  defaultPage?: SettingsPageId;
  theme: PlaneTheme;
  onSetTheme: (theme: PlaneTheme, origin?: ThemeTransitionOrigin) => void;
  authState: AuthMeResponse | null;
  users: TeamMember[];
  issues?: IssueSummary[];
  workspaceLabels: IssueLabel[];
  onLabelsChanged: () => Promise<void>;
  onAuthChanged: (next: AuthMeResponse | null) => void;
  onOpenAuth: () => void;
  onBackToApp?: () => void;
  onOpenAppSection?: (
    section: "teams" | "automations" | "pages" | "projects" | "agent",
  ) => void;
}

const ROLES: WorkspaceRole[] = ["owner", "admin", "member", "viewer"];

function mapTabToPage(tab?: SettingsTab): SettingsPageId {
  switch (tab) {
    case "members":
      return "admin_members";
    case "labels":
      return "issue_labels";
    case "security":
      return "admin_security";
    case "general":
    default:
      return "overview";
  }
}

function parseDeviceLabel(session: UserSessionInfo): string {
  const ua = session.user_agent ?? "";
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

  if (browser && os) return `${browser} on ${os}`;
  if (browser) return browser;
  if (os) return `${os} browser`;

  const clean = session.name
    .replace(/^nexus[-_]/i, "Nexus ")
    .replace(/[-_]+/g, " ")
    .trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Web session";
}

function getRolePillClass(role: WorkspaceRole | null): string {
  if (role === "owner" || role === "admin") {
    return "border-indigo-500/25 bg-indigo-500/12 text-indigo-600 dark:text-indigo-300";
  }
  return "border-[var(--plane-border)] bg-[var(--plane-elevated)] text-[var(--plane-text-secondary)]";
}

export function ProjectSettingsView({
  defaultTab,
  defaultPage,
  theme,
  onSetTheme,
  authState,
  users,
  issues = [],
  workspaceLabels,
  onLabelsChanged,
  onAuthChanged,
  onOpenAuth,
  onBackToApp,
  onOpenAppSection,
}: ProjectSettingsViewProps) {
  const [activePage, setActivePage] = useState<SettingsPageId>(
    defaultPage ?? mapTabToPage(defaultTab),
  );
  const [navSearch, setNavSearch] = useState("");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState<number | null>(
    null,
  );

  const workspaces = authState?.workspaces ?? [];
  const activeWorkspace: WorkspaceSummary | null =
    workspaces.find((w) => w.id === selectedWorkspaceId) ??
    workspaces[0] ??
    null;
  const teamName = authState?.user.name ?? "Mao Seavik";

  const query = navSearch.trim().toLowerCase();

  const showOverview =
    !query ||
    SETTINGS_OVERVIEW_ITEM.label.toLowerCase().includes(query) ||
    SETTINGS_OVERVIEW_ITEM.keywords.includes(query);

  const filteredGroups = useMemo(() => {
    if (!query) return SETTINGS_NAV_GROUPS;
    return SETTINGS_NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          item.label.toLowerCase().includes(query) ||
          item.keywords.toLowerCase().includes(query) ||
          group.label.toLowerCase().includes(query),
      ),
    })).filter((group) => group.items.length > 0);
  }, [query]);

  const showPrimaryTeam =
    !query ||
    teamName.toLowerCase().includes(query) ||
    "your teams".includes(query);
  const showCreateTeam =
    !query ||
    "create a team".includes(query) ||
    "your teams".includes(query);
  const hasAnyNavMatch =
    showOverview ||
    filteredGroups.length > 0 ||
    showPrimaryTeam ||
    showCreateTeam;

  function selectPage(id: SettingsPageId) {
    setActivePage(id);
    setMobileNavOpen(false);
  }

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-[var(--plane-canvas)] text-[var(--plane-text)]">
      {/* Mobile Drawer Backdrop */}
      {mobileNavOpen && (
        <div
          className="animate-backdrop-in fixed inset-0 z-30 bg-black/65 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Linear-Style Dedicated Settings Sidebar */}
      <aside
        aria-label="Settings navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-[252px] shrink-0 flex-col border-r border-[var(--plane-border)] bg-[var(--plane-sidebar)] transition-transform duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileNavOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Back Pill + Search Bar (Matches Reference Screenshots 1-to-1) */}
        <div className="shrink-0 space-y-3 px-3.5 pt-3.5 pb-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onBackToApp}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--plane-elevated)] px-3 text-[12.5px] font-medium text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)] transition hover:bg-[var(--plane-hover)] hover:ring-[var(--plane-border-strong)]"
            >
              <ChevronLeftIcon className="size-3.5 text-[var(--plane-text-secondary)]" />
              <span>Back to app</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label="Close settings menu"
              className="inline-flex size-7 items-center justify-center rounded-md text-[var(--plane-text-muted)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)] lg:hidden"
            >
              <XIcon className="size-4" />
            </button>
          </div>

          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[var(--plane-text-muted)]" />
            <input
              type="text"
              value={navSearch}
              onChange={(e) => setNavSearch(e.target.value)}
              placeholder="Search..."
              aria-label="Search settings"
              className="h-8.5 w-full rounded-full border border-[var(--plane-border-strong)]/70 bg-[var(--plane-canvas)] pr-7 pl-8.5 text-[12.5px] text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] transition focus:border-[var(--plane-accent)] focus:ring-2 focus:ring-[var(--plane-accent)]/25 focus:outline-none"
            />
            {navSearch && (
              <button
                type="button"
                onClick={() => setNavSearch("")}
                aria-label="Clear settings search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--plane-text-muted)] hover:text-[var(--plane-text)]"
              >
                <XIcon className="size-3" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Settings Sections */}
        <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-3 pt-1 pb-6">
          {!hasAnyNavMatch ? (
            <p className="px-2 py-8 text-center text-xs text-[var(--plane-text-muted)]">
              No settings match &ldquo;{navSearch}&rdquo;
            </p>
          ) : (
            <>
              {/* Standalone Overview Entry */}
              {showOverview && (
                <div>
                  <button
                    type="button"
                    onClick={() => selectPage("overview")}
                    className={`group flex h-8.5 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition ${
                      activePage === "overview"
                        ? "bg-[var(--plane-elevated)] font-medium text-[var(--plane-text)]"
                        : "font-normal text-[var(--plane-text-secondary)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                    }`}
                  >
                    <span
                      className={
                        activePage === "overview"
                          ? "text-[var(--plane-text)]"
                          : "text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]"
                      }
                    >
                      {SETTINGS_OVERVIEW_ITEM.icon}
                    </span>
                    <span className="truncate">
                      {SETTINGS_OVERVIEW_ITEM.label}
                    </span>
                  </button>
                </div>
              )}

              {/* Grouped Sections: Issues, Projects, Features, Integrations, Administration */}
              {filteredGroups.map((group) => (
                <div key={group.id} className="space-y-0.5">
                  <p className="px-2.5 pb-1 text-[11.5px] font-medium text-[var(--plane-text-muted)]">
                    {group.label}
                  </p>
                  {group.items.map((item) => {
                    const active = activePage === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectPage(item.id)}
                        className={`group flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition ${
                          active
                            ? "bg-[var(--plane-elevated)] font-medium text-[var(--plane-text)]"
                            : "font-normal text-[var(--plane-text-secondary)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                        }`}
                      >
                        <span
                          className={
                            active
                              ? "text-[var(--plane-text)]"
                              : "text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]"
                          }
                        >
                          {item.icon}
                        </span>
                        <span className="min-w-0 flex-1 truncate">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}

              {/* Your teams Section (Matches Screenshot 2 Bottom) */}
              {(showPrimaryTeam || showCreateTeam) && (
                <div className="space-y-0.5">
                  <p className="px-2.5 pb-1 text-[11.5px] font-medium text-[var(--plane-text-muted)]">
                    Your teams
                  </p>

                  {showPrimaryTeam && (
                    <button
                      type="button"
                      onClick={() => selectPage("team_primary")}
                      className={`group flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition ${
                        activePage === "team_primary"
                          ? "bg-[var(--plane-elevated)] font-medium text-[var(--plane-text)]"
                          : "font-normal text-[var(--plane-text-secondary)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                      }`}
                    >
                      <TeamIdentityBadge size="xs" />
                      <span className="min-w-0 flex-1 truncate">{teamName}</span>
                    </button>
                  )}

                  {showCreateTeam && (
                    <button
                      type="button"
                      onClick={() => selectPage("team_create")}
                      className={`group flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-[13px] transition ${
                        activePage === "team_create"
                          ? "bg-[var(--plane-elevated)] font-medium text-[var(--plane-text)]"
                          : "font-normal text-[var(--plane-text-secondary)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                      }`}
                    >
                      <PlusIcon className="size-3.5 shrink-0 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
                      <span className="min-w-0 flex-1 truncate">
                        Create a team
                      </span>
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </nav>
      </aside>

      {/* Right Calm Editorial Settings Canvas */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[var(--plane-canvas)]">
        {/* Mobile Header (shown only below lg breakpoint) */}
        <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-[var(--plane-border)] px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-2.5 text-xs font-medium text-[var(--plane-text)]"
          >
            <MenuIcon className="size-3.5" />
            <span>Settings menu</span>
          </button>

          <button
            type="button"
            onClick={onBackToApp}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--plane-elevated)] px-3 text-xs font-medium text-[var(--plane-text)]"
          >
            <ChevronLeftIcon className="size-3.5" />
            <span>Back to app</span>
          </button>
        </div>

        {/* Workspace Selector Strip when user owns multiple workspaces */}
        {workspaces.length > 1 && (
          <div className="flex h-10 shrink-0 items-center justify-end gap-2 border-b border-[var(--plane-border)]/70 px-6 text-xs">
            <span className="text-[var(--plane-text-muted)]">Workspace:</span>
            <select
              aria-label="Select workspace"
              value={activeWorkspace?.id ?? ""}
              onChange={(e) => setSelectedWorkspaceId(Number(e.target.value))}
              className="h-7 rounded-md border border-[var(--plane-border)] bg-[var(--plane-surface)] px-2 text-xs font-medium text-[var(--plane-text)] focus:border-[var(--plane-accent)] focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  {ws.name}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Scrollable Content Column */}
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[720px] px-5 py-8 sm:px-10 sm:py-10">
            {activePage === "overview" ? (
              <WorkspaceOverviewSection
                key={activeWorkspace?.id ?? "default-ws"}
                workspace={activeWorkspace}
                teamName={teamName}
                theme={theme}
                onSetTheme={onSetTheme}
                membersCount={users.length}
                issues={issues}
                labels={workspaceLabels}
                onAuthChanged={onAuthChanged}
                onOpenAuth={onOpenAuth}
                onNavigatePage={setActivePage}
              />
            ) : activePage === "admin_general" ? (
              <GeneralSettingsSection
                key={activeWorkspace?.id ?? "default-ws"}
                theme={theme}
                onSetTheme={onSetTheme}
                workspace={activeWorkspace}
                onAuthChanged={onAuthChanged}
              />
            ) : activePage === "admin_members" ? (
              <MembersSettingsSection
                authState={authState}
                workspace={activeWorkspace}
                users={users}
                onOpenAuth={onOpenAuth}
              />
            ) : activePage === "issue_labels" ? (
              <LabelsManagerSection
                labels={workspaceLabels}
                onLabelsChanged={onLabelsChanged}
              />
            ) : activePage === "admin_security" ? (
              <SessionsSecuritySection
                authState={authState}
                onAuthChanged={onAuthChanged}
                onOpenAuth={onOpenAuth}
              />
            ) : (
              <SettingsFeaturePages
                pageId={activePage}
                workspace={activeWorkspace}
                teamName={teamName}
                membersCount={users.length}
                issues={issues}
                labels={workspaceLabels}
                onNavigatePage={setActivePage}
                onOpenAppSection={onOpenAppSection}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

/* ------------------------ LIVE: GENERAL SETTINGS -------------------------- */

function GeneralSettingsSection({
  theme,
  onSetTheme,
  workspace,
  onAuthChanged,
}: {
  theme: PlaneTheme;
  onSetTheme: (theme: PlaneTheme, origin?: ThemeTransitionOrigin) => void;
  workspace: WorkspaceSummary | null;
  onAuthChanged: (next: AuthMeResponse | null) => void;
}) {
  const canEdit = workspace?.role === "owner" || workspace?.role === "admin";
  const [name, setName] = useState(workspace?.name ?? "Nexus Engineering");
  const [description, setDescription] = useState(workspace?.description ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [copiedSlug, setCopiedSlug] = useState(false);

  const isDirty =
    workspace !== null &&
    (name.trim() !== workspace.name ||
      description.trim() !== (workspace.description ?? ""));

  useEffect(() => {
    if (!savedMsg) return;
    const timer = window.setTimeout(() => setSavedMsg(null), 3200);
    return () => window.clearTimeout(timer);
  }, [savedMsg]);

  async function handleSaveWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !canEdit || !name.trim()) return;
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      await workspacesApi.update(workspace.id, {
        name: name.trim(),
        description: description.trim() || null,
      });
      const me = await authApi.me();
      onAuthChanged(me);
      setSavedMsg("Workspace settings saved.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleCopySlug() {
    if (!workspace) return;
    try {
      await navigator.clipboard.writeText(`/${workspace.slug}`);
      setCopiedSlug(true);
      window.setTimeout(() => setCopiedSlug(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
          General
        </h1>
        <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
          Manage workspace identity, appearance, and API configuration.
        </p>
      </div>

      {error && (
        <ErrorBanner compact message={error} onDismiss={() => setError(null)} />
      )}
      {savedMsg && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300"
        >
          {savedMsg}
        </div>
      )}

      <section className="space-y-2.5">
        <h2 className="text-xs font-medium text-[var(--plane-text-secondary)]">
          Workspace
        </h2>

        <form
          onSubmit={handleSaveWorkspace}
          className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]"
        >
          <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <label
                htmlFor="settings-ws-name"
                className="block text-[13px] font-medium text-[var(--plane-text)]"
              >
                Workspace name
              </label>
              <p className="mt-0.5 text-xs text-[var(--plane-text-muted)]">
                Displayed in the sidebar switcher and team notifications.
              </p>
            </div>
            {canEdit ? (
              <input
                id="settings-ws-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="h-8 w-full rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] focus:border-[var(--plane-accent)] focus:outline-none sm:w-64"
              />
            ) : (
              <span className="text-xs font-medium text-[var(--plane-text)]">
                {name}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div className="min-w-0">
              <label
                htmlFor="settings-ws-desc"
                className="block text-[13px] font-medium text-[var(--plane-text)]"
              >
                Description
              </label>
              <p className="mt-0.5 text-xs text-[var(--plane-text-muted)]">
                Short summary of what your organization ships here.
              </p>
            </div>
            {canEdit ? (
              <input
                id="settings-ws-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a short description..."
                className="h-8 w-full rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none sm:w-64"
              />
            ) : (
              <span className="text-xs text-[var(--plane-text-secondary)]">
                {description || "No description"}
              </span>
            )}
          </div>

          {workspace && (
            <div className="flex items-center justify-between gap-4 px-4 py-3.5">
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-[var(--plane-text)]">
                  Workspace slug
                </p>
                <p className="mt-0.5 text-xs text-[var(--plane-text-muted)]">
                  Unique URL identifier for your workspace.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span className="font-mono text-xs text-[var(--plane-text-secondary)]">
                  /{workspace.slug}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopySlug()}
                  className="rounded-md border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2 py-1 text-[11px] font-medium text-[var(--plane-text-secondary)] transition hover:border-[var(--plane-border-strong)] hover:text-[var(--plane-text)]"
                >
                  {copiedSlug ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}

          {canEdit && isDirty && (
            <div className="flex items-center justify-end gap-2 bg-[var(--plane-sidebar)] px-4 py-2.5">
              <button
                type="button"
                onClick={() => {
                  setName(workspace?.name ?? "Nexus Engineering");
                  setDescription(workspace?.description ?? "");
                }}
                className="inline-flex h-7 items-center rounded-md px-2.5 text-xs text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={saving || !name.trim()}
                className="inline-flex h-7 items-center gap-1.5 rounded-md bg-[var(--plane-accent)] px-3 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] disabled:opacity-50"
              >
                {saving && <SpinnerIcon className="size-3" />}
                <span>Save changes</span>
              </button>
            </div>
          )}
        </form>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xs font-medium text-[var(--plane-text-secondary)]">
          Appearance
        </h2>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] px-4 py-3.5">
          <div>
            <p className="text-[13px] font-medium text-[var(--plane-text)]">
              Interface theme
            </p>
            <p className="mt-0.5 text-xs text-[var(--plane-text-muted)]">
              Select how Nexus looks on this device.
            </p>
          </div>
          <div
            role="group"
            aria-label="Interface theme"
            className="inline-flex rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] p-0.5 text-xs"
          >
            {(["dark", "light"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={theme === option}
                onClick={(e) => onSetTheme(option, e)}
                className={`h-7 rounded-md px-3.5 font-medium capitalize transition active:scale-[0.97] ${
                  theme === option
                    ? "bg-[var(--plane-elevated)] text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border-strong)]/60"
                    : "text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="text-xs font-medium text-[var(--plane-text-secondary)]">
          Environment
        </h2>
        <dl className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] text-xs">
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-[var(--plane-text-secondary)]">Your role</dt>
            <dd className="font-medium capitalize text-[var(--plane-text)]">
              {workspace?.role ?? "Member"}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-[var(--plane-text-secondary)]">API endpoint</dt>
            <dd className="truncate font-mono text-[11.5px] text-[var(--plane-text-muted)]">
              {API_BASE_URL}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-[var(--plane-text-secondary)]">Version</dt>
            <dd className="font-mono text-[11.5px] text-[var(--plane-text-muted)]">
              v0.1.0
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

/* ------------------------ LIVE: MEMBERS SETTINGS -------------------------- */

function MembersSettingsSection({
  authState,
  workspace,
  users,
  onOpenAuth,
}: {
  authState: AuthMeResponse | null;
  workspace: WorkspaceSummary | null;
  users: TeamMember[];
  onOpenAuth: () => void;
}) {
  if (!authState || !workspace) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] p-5">
          <div>
            <h1 className="text-sm font-semibold text-[var(--plane-text)]">
              Sign in to manage workspace access
            </h1>
            <p className="mt-1 text-xs text-[var(--plane-text-muted)]">
              Authenticate to invite teammates, update roles, or remove members.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
          >
            Sign in
          </button>
        </div>

        {users.length > 0 && (
          <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center gap-3 px-4 py-3"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--plane-elevated)] text-[10.5px] font-semibold text-[var(--plane-text)]">
                  {getInitials(u.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium text-[var(--plane-text)]">
                    {u.name}
                  </p>
                  <p className="truncate text-xs text-[var(--plane-text-muted)]">
                    {u.email}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <WorkspaceMembersLiveList
      key={workspace.id}
      workspace={workspace}
      currentUserId={authState.user.id}
    />
  );
}

function WorkspaceMembersLiveList({
  workspace,
  currentUserId,
}: {
  workspace: WorkspaceSummary;
  currentUserId: number;
}) {
  const [members, setMembers] = useState<WorkspaceMemberInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<WorkspaceRole>("member");
  const [inviting, setInviting] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<number | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  const canManage = workspace.role === "owner" || workspace.role === "admin";
  const assignableRoles = useMemo(
    () => ROLES.filter((r) => r !== "owner" || workspace.role === "owner"),
    [workspace.role],
  );

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3200);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  useEffect(() => {
    const controller = new AbortController();
    workspacesApi
      .listMembers(workspace.id, controller.signal)
      .then((list) => {
        setMembers(list);
        setError(null);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [workspace.id]);

  const visibleMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        (m.user?.name.toLowerCase().includes(q) ?? false) ||
        (m.user?.email.toLowerCase().includes(q) ?? false) ||
        m.role.toLowerCase().includes(q),
    );
  }, [members, search]);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    const email = inviteEmail.trim();
    if (!email) return;
    setError(null);
    setFeedback(null);
    setInviting(true);
    try {
      const created = await workspacesApi.addMember(workspace.id, {
        email,
        role: inviteRole,
      });
      setMembers((prev) => [...prev, created]);
      setInviteEmail("");
      setInviteOpen(false);
      setFeedback(`Added ${email} as ${inviteRole}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setInviting(false);
    }
  }

  async function handleRoleChange(memberId: number, role: WorkspaceRole) {
    setError(null);
    setFeedback(null);
    setBusyMemberId(memberId);
    try {
      const updated = await workspacesApi.updateMemberRole(
        workspace.id,
        memberId,
        role,
      );
      setMembers((prev) =>
        prev.map((m) => (m.id === memberId ? updated : m)),
      );
      setFeedback(`Updated role to ${role}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyMemberId(null);
    }
  }

  async function handleRemove(member: WorkspaceMemberInfo) {
    setError(null);
    setFeedback(null);
    setBusyMemberId(member.id);
    try {
      await workspacesApi.removeMember(workspace.id, member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      setConfirmRemoveId(null);
      setFeedback(`Removed ${member.user?.name ?? "member"}.`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyMemberId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            Members
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Manage who has access to {workspace.name} and their permission role.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={() => setInviteOpen((prev) => !prev)}
            className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
          >
            {inviteOpen ? "Cancel" : "Invite member"}
          </button>
        )}
      </div>

      {error && (
        <ErrorBanner compact message={error} onDismiss={() => setError(null)} />
      )}
      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300"
        >
          {feedback}
        </div>
      )}

      {canManage && inviteOpen && (
        <form
          onSubmit={handleInvite}
          className="animate-modal-in flex flex-wrap items-center gap-2 rounded-xl border border-[var(--plane-border-strong)] bg-[var(--plane-surface)] p-3"
        >
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            autoFocus
            required
            placeholder="teammate@nexus.dev"
            aria-label="Member email address"
            className="h-8 min-w-[200px] flex-1 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value as WorkspaceRole)}
            aria-label="Member role"
            className="h-8 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2.5 text-xs capitalize text-[var(--plane-text)] focus:border-[var(--plane-accent)] focus:outline-none"
          >
            {assignableRoles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={inviting || !inviteEmail.trim()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] disabled:opacity-50"
          >
            {inviting && <SpinnerIcon className="size-3" />}
            <span>Add</span>
          </button>
        </form>
      )}

      <div className="flex items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by name, email, or role..."
          aria-label="Filter members"
          className="h-8 w-full max-w-xs rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
        />
        <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--plane-text-muted)]">
          {visibleMembers.length}{" "}
          {visibleMembers.length === 1 ? "member" : "members"}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-[var(--plane-text-muted)]">
            <SpinnerIcon className="size-3.5 text-[var(--plane-accent)]" />
            <span>Loading members...</span>
          </div>
        ) : visibleMembers.length === 0 ? (
          <p className="py-10 text-center text-xs text-[var(--plane-text-muted)]">
            {search ? "No members match your filter." : "No members yet."}
          </p>
        ) : (
          <div className="divide-y divide-[var(--plane-border)]/70">
            {visibleMembers.map((member) => {
              const isSelf = member.user_id === currentUserId;
              const isBusy = busyMemberId === member.id;
              const canEditRow =
                canManage &&
                !isSelf &&
                (member.role !== "owner" || workspace.role === "owner");
              const confirming = confirmRemoveId === member.id;

              return (
                <div
                  key={member.id}
                  className="group flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-[var(--plane-hover)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[var(--plane-elevated)] text-[11px] font-semibold text-[var(--plane-text)]">
                      {getInitials(member.user?.name ?? "?")}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-[13px] font-medium text-[var(--plane-text)]">
                          {member.user?.name ?? `User #${member.user_id}`}
                        </p>
                        {isSelf && (
                          <span className="rounded bg-[var(--plane-elevated)] px-1.5 py-px text-[10px] text-[var(--plane-text-muted)]">
                            You
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-[var(--plane-text-muted)]">
                        {member.user?.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {canEditRow ? (
                      <>
                        <select
                          value={member.role}
                          disabled={isBusy}
                          aria-label={`Role for ${member.user?.name ?? member.id}`}
                          onChange={(e) =>
                            void handleRoleChange(
                              member.id,
                              e.target.value as WorkspaceRole,
                            )
                          }
                          className="h-7 rounded-md border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2 text-xs capitalize text-[var(--plane-text)] focus:border-[var(--plane-accent)] focus:outline-none disabled:opacity-50"
                        >
                          {assignableRoles.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>

                        {confirming ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleRemove(member)}
                              className="h-7 rounded-md bg-rose-600 px-2.5 text-[11px] font-medium text-white hover:bg-rose-500 disabled:opacity-50"
                            >
                              {isBusy ? "Removing..." : "Confirm"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRemoveId(null)}
                              className="h-7 rounded-md border border-[var(--plane-border)] px-2 text-[11px] text-[var(--plane-text-secondary)]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmRemoveId(member.id)}
                            className="h-7 rounded-md px-2 text-xs text-[var(--plane-text-muted)] transition hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50"
                          >
                            Remove
                          </button>
                        )}
                      </>
                    ) : (
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${getRolePillClass(member.role)}`}
                      >
                        {member.role}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------- LIVE: ISSUE LABELS ----------------------------- */

function LabelsManagerSection({
  labels,
  onLabelsChanged,
}: {
  labels: IssueLabel[];
  onLabelsChanged: () => Promise<void>;
}) {
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(LABEL_COLOR_PRESETS[0]);
  const [creating, setCreating] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<{
    message: string;
    details: string[];
  } | null>(null);

  const visibleLabels = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return labels;
    return labels.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        (l.description?.toLowerCase().includes(q) ?? false),
    );
  }, [labels, search]);

  async function handleCreateLabel(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError({ message: "Label name is required.", details: [] });
      return;
    }
    setError(null);
    setCreating(true);
    try {
      await labelsApi.create({
        name: trimmed,
        color,
        description: description.trim() || null,
      });
      setName("");
      setDescription("");
      setCreateOpen(false);
      await onLabelsChanged();
    } catch (err) {
      setError({
        message: getErrorMessage(err),
        details: getFieldErrors(err),
      });
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(labelId: number) {
    setError(null);
    setDeletingId(labelId);
    try {
      await labelsApi.remove(labelId);
      setConfirmDeleteId(null);
      await onLabelsChanged();
    } catch (err) {
      setError({
        message: getErrorMessage(err),
        details: getFieldErrors(err),
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            Issue labels
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Categorize and filter work items across teams and projects.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen((prev) => !prev)}
          className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
        >
          {createOpen ? "Cancel" : "New label"}
        </button>
      </div>

      {error && (
        <ErrorBanner
          compact
          message={error.message}
          details={error.details}
          onDismiss={() => setError(null)}
        />
      )}

      {createOpen && (
        <form
          onSubmit={handleCreateLabel}
          className="animate-modal-in space-y-3.5 rounded-xl border border-[var(--plane-border-strong)] bg-[var(--plane-surface)] p-4"
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus
              required
              placeholder="Label name (e.g. Performance)"
              aria-label="Label name"
              className="h-8 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Optional description"
              aria-label="Label description"
              className="h-8 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--plane-text)]">
                <span
                  className="size-2 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span>{name.trim() || "Preview"}</span>
              </span>

              <div className="flex items-center gap-1.5">
                {LABEL_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setColor(preset)}
                    aria-label={`Select color ${preset}`}
                    className={`size-4.5 rounded-full transition ${
                      color === preset
                        ? "scale-110 ring-2 ring-[var(--plane-accent)] ring-offset-2 ring-offset-[var(--plane-surface)]"
                        : "opacity-75 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: preset }}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="inline-flex h-7.5 items-center gap-1.5 rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] disabled:opacity-50"
            >
              {creating && <SpinnerIcon className="size-3" />}
              <span>Create label</span>
            </button>
          </div>
        </form>
      )}

      <div className="flex items-center justify-between gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter labels..."
          aria-label="Filter labels"
          className="h-8 w-full max-w-xs rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
        />
        <span className="shrink-0 font-mono text-xs tabular-nums text-[var(--plane-text-muted)]">
          {visibleLabels.length} {visibleLabels.length === 1 ? "label" : "labels"}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
        {visibleLabels.length === 0 ? (
          <p className="py-10 text-center text-xs text-[var(--plane-text-muted)]">
            {search
              ? "No labels match your filter."
              : "No workspace labels created yet."}
          </p>
        ) : (
          <div className="divide-y divide-[var(--plane-border)]/70">
            {visibleLabels.map((label) => {
              const isDeleting = deletingId === label.id;
              const confirming = confirmDeleteId === label.id;
              return (
                <div
                  key={label.id}
                  className="group flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-[var(--plane-hover)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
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

                  <div className="flex items-center gap-3">
                    {typeof label.issues_count === "number" && (
                      <span className="font-mono text-xs tabular-nums text-[var(--plane-text-muted)]">
                        {label.issues_count}{" "}
                        {label.issues_count === 1 ? "issue" : "issues"}
                      </span>
                    )}

                    {confirming ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isDeleting}
                          onClick={() => void handleDelete(label.id)}
                          className="h-7 rounded-md bg-rose-600 px-2.5 text-[11px] font-medium text-white hover:bg-rose-500 disabled:opacity-50"
                        >
                          {isDeleting ? "Deleting..." : "Confirm"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="h-7 rounded-md border border-[var(--plane-border)] px-2 text-[11px] text-[var(--plane-text-secondary)]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(label.id)}
                        className="h-7 rounded-md px-2 text-xs text-[var(--plane-text-muted)] transition hover:bg-rose-500/10 hover:text-rose-500"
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
  );
}

/* ----------------------- LIVE: SECURITY & SESSIONS ------------------------ */

function SessionsSecuritySection({
  authState,
  onAuthChanged,
  onOpenAuth,
}: {
  authState: AuthMeResponse | null;
  onAuthChanged: (next: AuthMeResponse | null) => void;
  onOpenAuth: () => void;
}) {
  const [sessions, setSessions] = useState<UserSessionInfo[]>([]);
  const [loading, setLoading] = useState(Boolean(authState));
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmRevokeAll, setConfirmRevokeAll] = useState(false);

  const authUserId = authState?.user.id ?? null;

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 3400);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  const reloadSessions = useCallback(async () => {
    try {
      const list = await authApi.listSessions(false);
      setSessions(list);
      setError(null);
    } catch (err: unknown) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    if (authUserId === null) return;
    const controller = new AbortController();
    authApi
      .listSessions(false, controller.signal)
      .then((list) => {
        setSessions(list);
        setError(null);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [authUserId]);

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

  if (!authState) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] p-5">
        <div>
          <h1 className="text-sm font-semibold text-[var(--plane-text)]">
            No active session
          </h1>
          <p className="mt-1 text-xs text-[var(--plane-text-muted)]">
            Sign in to review active devices, rotate credentials, or revoke
            sessions.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenAuth}
          className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
        >
          Sign in
        </button>
      </div>
    );
  }

  async function handleRotate() {
    setError(null);
    setFeedback(null);
    setBusyAction("rotate");
    try {
      await authApi.refresh();
      const me = await authApi.me();
      onAuthChanged(me);
      await reloadSessions();
      setFeedback("Session token rotated and previous token revoked.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRevoke(sessionId: number, isCurrent: boolean) {
    setError(null);
    setFeedback(null);
    setBusyAction(`revoke-${sessionId}`);
    try {
      await authApi.revokeSession(sessionId);
      if (isCurrent) {
        onAuthChanged(null);
      } else {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        setFeedback("Device session revoked.");
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleLogoutAll() {
    setError(null);
    setConfirmRevokeAll(false);
    setBusyAction("logout-all");
    try {
      await authApi.logoutAll();
      onAuthChanged(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            Security
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Signed in as {authState.user.name} ({authState.user.email}).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleRotate()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-3 text-xs font-medium text-[var(--plane-text)] transition hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-elevated)] disabled:opacity-50"
          >
            {busyAction === "rotate" && <SpinnerIcon className="size-3" />}
            <span>Rotate token</span>
          </button>

          {confirmRevokeAll ? (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleLogoutAll()}
                className="inline-flex h-8 items-center rounded-lg bg-rose-600 px-3 text-xs font-medium text-white hover:bg-rose-500 disabled:opacity-50"
              >
                Confirm all
              </button>
              <button
                type="button"
                onClick={() => setConfirmRevokeAll(false)}
                className="inline-flex h-8 items-center rounded-lg border border-[var(--plane-border)] px-2.5 text-xs text-[var(--plane-text-secondary)]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={busyAction !== null || sessions.length === 0}
              onClick={() => setConfirmRevokeAll(true)}
              className="inline-flex h-8 items-center rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-medium text-rose-600 transition hover:bg-rose-500/20 disabled:opacity-50 dark:text-rose-300"
            >
              Revoke all
            </button>
          )}
        </div>
      </div>

      {error && (
        <ErrorBanner compact message={error} onDismiss={() => setError(null)} />
      )}
      {feedback && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300"
        >
          {feedback}
        </div>
      )}

      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium text-[var(--plane-text-secondary)]">
            Active devices
          </h2>
          <span className="font-mono text-xs tabular-nums text-[var(--plane-text-muted)]">
            {sortedSessions.length} active
          </span>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-xs text-[var(--plane-text-muted)]">
              <SpinnerIcon className="size-3.5 text-[var(--plane-accent)]" />
              <span>Loading sessions...</span>
            </div>
          ) : sortedSessions.length === 0 ? (
            <p className="py-10 text-center text-xs text-[var(--plane-text-muted)]">
              No active device sessions found.
            </p>
          ) : (
            <div className="divide-y divide-[var(--plane-border)]/70">
              {sortedSessions.map((session) => {
                const isBusy = busyAction === `revoke-${session.id}`;
                return (
                  <div
                    key={session.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition hover:bg-[var(--plane-hover)]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-medium text-[var(--plane-text)]">
                          {parseDeviceLabel(session)}
                        </span>
                        {session.is_current && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-px text-[10px] font-medium text-emerald-600 dark:text-emerald-300">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Current
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--plane-text-muted)]">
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
                              Expires {formatShortDate(session.expires_at)}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        void handleRevoke(session.id, session.is_current)
                      }
                      className="h-7 rounded-md px-2.5 text-xs text-[var(--plane-text-secondary)] transition hover:bg-rose-500/10 hover:text-rose-500 disabled:opacity-50"
                    >
                      {isBusy
                        ? "Revoking..."
                        : session.is_current
                          ? "Sign out"
                          : "Revoke"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
