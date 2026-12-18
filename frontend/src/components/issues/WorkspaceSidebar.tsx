"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AgentPlaneIcon,
  AutomationsIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ComposeIcon,
  CubeIcon,
  CustomizeIcon,
  FocusTargetIcon,
  HomeIcon,
  IntakeIcon,
  IssuesStackIcon,
  LayersIcon,
  MoonIcon,
  MoreDotsIcon,
  PageDocIcon,
  PullRequestIcon,
  SearchIcon,
  SettingsIcon,
  SidebarPanelIcon,
  SunIcon,
  TeamIdentityBadge,
  TeamSquareIcon,
  UserPlusIcon,
  UsersGroupIcon,
  XIcon,
} from "@/components/icons/IssueIcons";
import { NexusLogo } from "@/components/icons/NexusLogo";
import {
  HelpQuestionIcon,
  HelpResourcesPopover,
  type HelpResourceModalId,
} from "@/components/workspace/HelpResourcesPopover";
import type {
  PersonalSidebarItemId,
  SidebarPreferences,
  WorkspaceSidebarItemId,
} from "@/components/workspace/SidebarFeatureViews";
import { getInitials } from "@/lib/issue-meta";
import type { PlaneTheme } from "@/lib/use-plane-theme";
import type { AuthMeResponse } from "@/types/auth";

export type PlaneSection =
  | "home"
  | "team_home"
  | "inbox"
  | "my_tasks"
  | "reviews"
  | "pages"
  | "agent"
  | "projects"
  | "team_projects"
  | "work_items"
  | "cycles"
  | "modules"
  | "views"
  | "team_views"
  | "automations"
  | "analytics"
  | "members"
  | "teams"
  | "settings";

export const APP_VERSION = "v0.1.0";

interface WorkspaceSidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  activeSection: PlaneSection;
  prefs: SidebarPreferences;
  authState: AuthMeResponse | null;
  apiOnline: boolean;
  theme: PlaneTheme;
  counts: {
    inbox: number;
    myTasks: number;
    reviews: number;
    members: number;
  };
  onToggleCollapse: () => void;
  onToggleTheme: () => void;
  onCloseMobile: () => void;
  onSelectSection: (section: PlaneSection) => void;
  onOpenCreateWorkItem: () => void;
  onOpenInvitePeople: () => void;
  onOpenCustomizeSidebar: () => void;
  onOpenHelpModal: (modal: HelpResourceModalId) => void;
  onOpenCommand: () => void;
  onOpenAuth: () => void;
}

export function WorkspaceSidebar({
  collapsed,
  mobileOpen,
  activeSection,
  prefs,
  authState,
  apiOnline,
  theme,
  counts,
  onToggleCollapse,
  onToggleTheme,
  onCloseMobile,
  onSelectSection,
  onOpenCreateWorkItem,
  onOpenInvitePeople,
  onOpenCustomizeSidebar,
  onOpenHelpModal,
  onOpenCommand,
  onOpenAuth,
}: WorkspaceSidebarProps) {
  const [workspaceGroupOpen, setWorkspaceGroupOpen] = useState(true);
  const [teamsGroupOpen, setTeamsGroupOpen] = useState(true);
  const [primaryTeamOpen, setPrimaryTeamOpen] = useState(true);
  const [activeNavScope, setActiveNavScope] = useState<"workspace" | "team">(
    "workspace",
  );
  const [workspaceMenuOpen, setWorkspaceMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [helpMenuOpen, setHelpMenuOpen] = useState(false);
  const [lastPromotedOverflowId, setLastPromotedOverflowId] =
    useState<WorkspaceSidebarItemId | null>(null);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const helpRef = useRef<HTMLDivElement | null>(null);

  const workspaceName = authState?.workspaces[0]?.name ?? "Nexus Engineering";
  const workspaceRole = authState?.workspaces[0]?.role ?? null;
  const userName = authState?.user.name ?? "Mao Seavik";
  const userEmail = authState?.user.email ?? null;
  const userInitials = getInitials(userName);

  useEffect(() => {
    if (!workspaceMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setWorkspaceMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setWorkspaceMenuOpen(false);
    }
    window.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [workspaceMenuOpen]);

  useEffect(() => {
    if (!moreMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setMoreMenuOpen(false);
    }
    window.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [moreMenuOpen]);

  useEffect(() => {
    if (!helpMenuOpen) return;
    function handleOutsideClick(e: MouseEvent) {
      if (helpRef.current && !helpRef.current.contains(e.target as Node)) {
        setHelpMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setHelpMenuOpen(false);
    }
    window.addEventListener("mousedown", handleOutsideClick);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleOutsideClick);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [helpMenuOpen]);

  type SidebarNavItem = {
    id: PlaneSection;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    visible: boolean;
  };

  const personalMetaMap: Record<
    PersonalSidebarItemId,
    Omit<SidebarNavItem, "visible">
  > = {
    inbox: {
      id: "inbox",
      label: "Inbox",
      icon: <IntakeIcon className="size-[15px] shrink-0" />,
      badge: counts.inbox,
    },
    my_tasks: {
      id: "my_tasks",
      label: "My issues",
      icon: <FocusTargetIcon className="size-[15px] shrink-0" />,
      badge: counts.myTasks,
    },
    reviews: {
      id: "reviews",
      label: "Reviews",
      icon: <PullRequestIcon className="size-[15px] shrink-0" />,
      badge: counts.reviews,
    },
    pages: {
      id: "pages",
      label: "Documents",
      icon: <PageDocIcon className="size-[15px] shrink-0" />,
    },
    agent: {
      id: "agent",
      label: "Agent",
      icon: <AgentPlaneIcon className="size-[15px] shrink-0" />,
    },
  };

  const personalItems: SidebarNavItem[] = prefs.personalOrder
    .map((id) => {
      const base = personalMetaMap[id];
      const rule = prefs.visibility[id];
      const hasBadge = typeof base.badge === "number" && base.badge > 0;
      const visible = rule === "always" || (rule === "badged" && hasBadge);
      return { ...base, visible };
    })
    .filter((item) => item.visible);

  const workspaceMetaMap: Record<
    WorkspaceSidebarItemId,
    Omit<SidebarNavItem, "visible">
  > = {
    home: {
      id: "home",
      label: "Home",
      icon: <HomeIcon className="size-[15px] shrink-0" />,
    },
    projects: {
      id: "projects",
      label: "Projects",
      icon: <CubeIcon className="size-[15px] shrink-0" />,
    },
    views: {
      id: "views",
      label: "Views",
      icon: <LayersIcon className="size-[15px] shrink-0" />,
    },
    automations: {
      id: "automations",
      label: "Automations",
      icon: <AutomationsIcon className="size-[15px] shrink-0" />,
    },
    members: {
      id: "members",
      label: "Members",
      icon: <UsersGroupIcon className="size-[15px] shrink-0" />,
    },
    teams: {
      id: "teams",
      label: "Teams",
      icon: <TeamSquareIcon className="size-[15px] shrink-0" />,
    },
  };

  const allWorkspaceOrdered: SidebarNavItem[] = prefs.workspaceOrder.map(
    (id) => ({
      ...workspaceMetaMap[id],
      visible: prefs.visibility[id] !== "hidden",
    }),
  );
  const workspaceItems = allWorkspaceOrdered.filter((item) => item.visible);
  const overflowWorkspaceItems = allWorkspaceOrdered.filter(
    (item) => !item.visible,
  );
  const activeOverflowItem =
    overflowWorkspaceItems.find((item) => item.id === activeSection) ?? null;
  const renderedOverflowItem =
    activeOverflowItem ??
    (lastPromotedOverflowId
      ? (overflowWorkspaceItems.find(
          (item) => item.id === lastPromotedOverflowId,
        ) ?? null)
      : null);
  const remainingOverflowItems = overflowWorkspaceItems.filter(
    (item) => item.id !== activeOverflowItem?.id,
  );

  const teamItems: Array<{
    id: PlaneSection;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "team_home",
      label: "Home",
      icon: <HomeIcon className="size-[14px] shrink-0" />,
    },
    {
      id: "work_items",
      label: "Issues",
      icon: <IssuesStackIcon className="size-[14px] shrink-0" />,
    },
    {
      id: "team_projects",
      label: "Projects",
      icon: <CubeIcon className="size-[14px] shrink-0" />,
    },
    {
      id: "team_views",
      label: "Views",
      icon: <LayersIcon className="size-[14px] shrink-0" />,
    },
  ];

  const isMoreActive = moreMenuOpen;

  return (
    <>
      {mobileOpen && (
        <div
          className="animate-backdrop-in fixed inset-0 z-30 bg-black/65 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        aria-label="Workspace sidebar"
        className={`fixed inset-y-0 left-0 z-40 flex shrink-0 flex-col border-r border-[var(--plane-border)] bg-[var(--plane-sidebar)] transition-[width,transform] duration-200 ease-out lg:static lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "w-[260px] lg:w-[64px]" : "w-[260px]"}`}
      >
        {/* Top Brand & Workspace Switcher Header (54px aligned with WorkspaceNavbar) */}
        <div
          ref={menuRef}
          className={`relative flex h-[54px] shrink-0 items-center border-b border-[var(--plane-border)] ${
            collapsed ? "justify-center px-2" : "justify-between gap-1.5 px-2.5"
          }`}
        >
          {!collapsed ? (
            <>
              <button
                type="button"
                onClick={() => setWorkspaceMenuOpen((prev) => !prev)}
                aria-expanded={workspaceMenuOpen}
                aria-haspopup="menu"
                className={`group flex min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition duration-150 ${
                  workspaceMenuOpen
                    ? "bg-[var(--plane-elevated)] ring-1 ring-inset ring-[var(--plane-border)]"
                    : "hover:bg-[var(--plane-hover)]"
                }`}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-[8px] bg-[var(--plane-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
                  <NexusLogo className="size-4" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-[13px] font-semibold leading-tight tracking-[-0.015em] text-[var(--plane-text)]">
                      {workspaceName}
                    </span>
                    <ChevronDownIcon
                      className={`size-3 shrink-0 text-[var(--plane-text-muted)] transition-transform duration-150 group-hover:text-[var(--plane-text)] ${
                        workspaceMenuOpen
                          ? "rotate-180 text-[var(--plane-text)]"
                          : "rotate-0"
                      }`}
                    />
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-[10.5px] leading-tight text-[var(--plane-text-muted)]">
                    <span
                      aria-hidden="true"
                      className={`size-1.5 shrink-0 rounded-full ${
                        apiOnline ? "bg-emerald-500" : "bg-amber-400"
                      }`}
                    />
                    {apiOnline ? (
                      <span className="truncate tabular-nums">
                        <span className="capitalize">
                          {workspaceRole ?? "Workspace"}
                        </span>
                        {" · "}
                        {counts.members}{" "}
                        {counts.members === 1 ? "member" : "members"}
                      </span>
                    ) : (
                      <span className="text-amber-500">Reconnecting...</span>
                    )}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={onToggleCollapse}
                title="Collapse sidebar ([)"
                aria-label="Collapse sidebar"
                className="hidden size-7 shrink-0 items-center justify-center rounded-md text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)] lg:inline-flex"
              >
                <SidebarPanelIcon className="size-3.5" />
              </button>

              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)] lg:hidden"
              >
                <XIcon className="size-4" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={`Expand ${workspaceName} sidebar ([)`}
              aria-label="Expand sidebar"
              className="flex size-8 items-center justify-center rounded-[8px] bg-[var(--plane-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition hover:bg-[var(--plane-accent-hover)] active:scale-[0.97]"
            >
              <NexusLogo className="size-4" />
            </button>
          )}

          {/* Workspace Switcher Dropdown Popover */}
          {workspaceMenuOpen && !collapsed && (
            <div
              role="menu"
              className="nexus-more-popover-in absolute top-[52px] left-2.5 z-50 w-[240px] overflow-hidden rounded-xl border border-[var(--plane-border-strong)] bg-[var(--plane-surface)] p-1.5 shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
            >
              <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--plane-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22)]">
                  <NexusLogo className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold leading-tight text-[var(--plane-text)]">
                    {workspaceName}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] leading-tight text-[var(--plane-text-muted)]">
                    {apiOnline ? (
                      <>
                        <span className="capitalize">
                          {workspaceRole ?? "Workspace"}
                        </span>
                        <span>·</span>
                        <span className="tabular-nums">
                          {counts.members}{" "}
                          {counts.members === 1 ? "member" : "members"}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="size-1.5 rounded-full bg-amber-400" />
                        <span className="text-amber-500">Reconnecting...</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="my-1 border-t border-[var(--plane-border)]" />

              <div className="space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    onSelectSection("settings");
                  }}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                >
                  <SettingsIcon className="size-3.5 text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]" />
                  <span>Workspace settings</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    onOpenInvitePeople();
                  }}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                >
                  <UserPlusIcon className="size-3.5 text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]" />
                  <span>Invite &amp; manage people</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    onOpenAuth();
                  }}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                >
                  <UsersGroupIcon className="size-3.5 text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]" />
                  <span>Switch workspace &amp; account</span>
                </button>
              </div>

              <div className="my-1 border-t border-[var(--plane-border)]" />

              <div className="space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    onOpenCreateWorkItem();
                  }}
                  className="group flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <ComposeIcon className="size-3.5 text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]" />
                    <span>New work item</span>
                  </span>
                  <kbd className="rounded border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-1.5 py-0.5 font-mono text-[10px] leading-none text-[var(--plane-text-muted)]">
                    C
                  </kbd>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    onToggleTheme();
                  }}
                  className="group flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    {theme === "dark" ? (
                      <SunIcon className="size-3.5 text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]" />
                    ) : (
                      <MoonIcon className="size-3.5 text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]" />
                    )}
                    <span>Appearance</span>
                  </span>
                  <span className="rounded-md bg-[var(--plane-elevated)] px-1.5 py-0.5 text-[10.5px] font-medium text-[var(--plane-text-muted)]">
                    {theme === "dark" ? "Dark" : "Light"}
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setWorkspaceMenuOpen(false);
                    onOpenCustomizeSidebar();
                  }}
                  className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                >
                  <CustomizeIcon className="size-3.5 text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]" />
                  <span>Customize sidebar...</span>
                </button>
              </div>

              <div className="my-1 border-t border-[var(--plane-border)]" />

              <Link
                href="/"
                role="menuitem"
                onClick={() => setWorkspaceMenuOpen(false)}
                className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--plane-text-secondary)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
              >
                <HomeIcon className="size-3.5 text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]" />
                <span>Product Home</span>
              </Link>
            </div>
          )}
        </div>

        {/* Nexus Inline Command Search + Quick Compose Action Strip */}
        <div
          className={`shrink-0 ${
            collapsed
              ? "flex flex-col items-center gap-1.5 px-2 pt-2.5 pb-1"
              : "flex items-center gap-1.5 px-2.5 pt-2.5 pb-1.5"
          }`}
        >
          {!collapsed ? (
            <>
              <button
                type="button"
                onClick={onOpenCommand}
                aria-label="Open command search"
                className="group flex h-8 min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)]/75 px-2.5 text-left text-[12px] text-[var(--plane-text-muted)] transition duration-150 hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-surface)] hover:text-[var(--plane-text-secondary)]"
              >
                <SearchIcon className="size-3.5 shrink-0 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
                <span className="min-w-0 flex-1 truncate">Quick search...</span>
                <kbd className="shrink-0 rounded border border-[var(--plane-border)] bg-[var(--plane-surface)] px-1.5 py-0.5 font-mono text-[10px] leading-none text-[var(--plane-text-muted)]">
                  ⌘K
                </kbd>
              </button>

              <button
                type="button"
                onClick={onOpenCreateWorkItem}
                title="New work item (C)"
                aria-label="Create new work item"
                className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] text-[var(--plane-text-secondary)] transition duration-150 hover:border-[var(--plane-accent)]/50 hover:bg-[var(--plane-accent-soft)] hover:text-[var(--plane-accent-text)] active:scale-[0.97]"
              >
                <ComposeIcon className="size-3.5" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenCreateWorkItem}
                title="New work item (C)"
                aria-label="Create new work item"
                className="flex size-8 items-center justify-center rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] text-[var(--plane-text-secondary)] transition hover:border-[var(--plane-accent)]/50 hover:bg-[var(--plane-accent-soft)] hover:text-[var(--plane-accent-text)]"
              >
                <ComposeIcon className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={onOpenCommand}
                title="Quick search (⌘K)"
                aria-label="Open command search"
                className="flex size-8 items-center justify-center rounded-lg text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
              >
                <SearchIcon className="size-4" />
              </button>
            </>
          )}
        </div>

        {/* Main Scrollable Navigation */}
        <nav
          aria-label="Primary sidebar navigation"
          className={`min-h-0 flex-1 overflow-y-auto pt-1.5 pb-4 ${
            collapsed ? "space-y-3 px-2" : "space-y-4 px-2.5"
          }`}
        >
          {/* Section 1: Personal Stack */}
          <div className="space-y-0.5">
            {personalItems.map((item) => {
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectSection(item.id)}
                  title={collapsed ? item.label : undefined}
                  className={`group relative flex w-full items-center rounded-lg transition duration-150 ${
                    collapsed
                      ? "h-8 justify-center px-0"
                      : "h-8 gap-2.5 px-2.5 text-left"
                  } ${
                    active
                      ? "bg-[var(--plane-elevated)] font-medium text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                      : "font-normal text-[var(--plane-text-secondary)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                  }`}
                >
                  {active && !collapsed && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-1.5 left-0 w-[2.5px] rounded-r-full bg-[var(--plane-accent)]"
                    />
                  )}

                  <span
                    className={
                      active
                        ? "text-[var(--plane-accent-text)]"
                        : "text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]"
                    }
                  >
                    {item.icon}
                  </span>

                  {!collapsed && (
                    <>
                      <span className="min-w-0 flex-1 truncate text-[13px] leading-5 tracking-[-0.008em]">
                        {item.label}
                      </span>
                      {prefs.badgeStyle !== "none" &&
                        typeof item.badge === "number" &&
                        item.badge > 0 &&
                        (prefs.badgeStyle === "dot" ? (
                          <span
                            aria-label={`${item.badge} unread`}
                            className="mr-1 size-1.5 shrink-0 rounded-full bg-[var(--plane-accent)]"
                          />
                        ) : (
                          <span
                            className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] leading-none tabular-nums ${
                              active
                                ? "bg-[var(--plane-accent-soft)] text-[var(--plane-accent-text)]"
                                : "bg-[var(--plane-canvas)] text-[var(--plane-text-muted)] ring-1 ring-inset ring-[var(--plane-border)]"
                            }`}
                          >
                            {item.badge}
                          </span>
                        ))}
                    </>
                  )}

                  {collapsed &&
                    prefs.badgeStyle !== "none" &&
                    typeof item.badge === "number" &&
                    item.badge > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 right-2 size-1.5 rounded-full bg-[var(--plane-accent)]"
                      />
                    )}
                </button>
              );
            })}
          </div>

          {/* Section 2: Workspace Group */}
          {!collapsed ? (
            <div className="space-y-1 border-t border-[var(--plane-border)]/70 pt-3">
              <button
                type="button"
                onClick={() => setWorkspaceGroupOpen((prev) => !prev)}
                className="group flex w-full items-center justify-between rounded-md px-2.5 py-1 text-left text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--plane-text-muted)] transition hover:text-[var(--plane-text-secondary)]"
              >
                <span>Workspace</span>
                <ChevronDownIcon
                  className={`size-3 transition-transform duration-150 ${
                    workspaceGroupOpen ? "rotate-0" : "-rotate-90"
                  }`}
                />
              </button>

              {workspaceGroupOpen && (
                <div className="space-y-0.5">
                  {workspaceItems.map((item) => {
                    const active =
                      activeSection === item.id &&
                      activeNavScope === "workspace";
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveNavScope("workspace");
                          onSelectSection(item.id);
                        }}
                        className={`group relative flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left transition duration-150 ${
                          active
                            ? "bg-[var(--plane-elevated)] font-medium text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                            : "font-normal text-[var(--plane-text-secondary)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-1.5 left-0 w-[2.5px] rounded-r-full bg-[var(--plane-accent)]"
                          />
                        )}
                        <span
                          className={
                            active
                              ? "text-[var(--plane-accent-text)]"
                              : "text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]"
                          }
                        >
                          {item.icon}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[13px] leading-5 tracking-[-0.008em]">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}

                  {/* Single Promoted Overflow Slot (Members / Teams animate into Workspace one at a time) */}
                  {renderedOverflowItem && (
                    <div
                      className={`collapsible-grid ${activeOverflowItem ? "" : "!mt-0"}`}
                      data-open={Boolean(activeOverflowItem)}
                    >
                      <div className="collapsible-inner">
                        <button
                          key={renderedOverflowItem.id}
                          type="button"
                          tabIndex={activeOverflowItem ? 0 : -1}
                          aria-hidden={!activeOverflowItem}
                          onClick={() => {
                            setActiveNavScope("workspace");
                            onSelectSection(renderedOverflowItem.id);
                          }}
                          className={`nexus-sidebar-slot-in group relative flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left transition duration-200 ${
                            activeOverflowItem
                              ? "bg-[var(--plane-elevated)] font-medium text-[var(--plane-text)] opacity-100 ring-1 ring-inset ring-[var(--plane-border)]"
                              : "pointer-events-none text-[var(--plane-text-secondary)] opacity-0"
                          }`}
                        >
                          {activeOverflowItem && (
                            <span
                              aria-hidden="true"
                              className="absolute inset-y-1.5 left-0 w-[2.5px] rounded-r-full bg-[var(--plane-accent)]"
                            />
                          )}
                          <span className="text-[var(--plane-accent-text)]">
                            {renderedOverflowItem.icon}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-[13px] leading-5 tracking-[-0.008em]">
                            {renderedOverflowItem.label}
                          </span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ••• More Button + Floating Popover */}
                  <div ref={moreRef} className="relative">
                    <button
                      type="button"
                      onClick={() => setMoreMenuOpen((prev) => !prev)}
                      aria-expanded={moreMenuOpen}
                      aria-haspopup="menu"
                      className={`group flex h-8 w-full items-center gap-2.5 rounded-lg px-2.5 text-left transition duration-150 ${
                        isMoreActive
                          ? "bg-[var(--plane-elevated)] font-medium text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                          : "font-normal text-[var(--plane-text-secondary)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                      }`}
                    >
                      <MoreDotsIcon
                        className={`size-[15px] shrink-0 transition-transform duration-150 ${
                          isMoreActive
                            ? "scale-105 text-[var(--plane-accent-text)]"
                            : "text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]"
                        }`}
                      />
                      <span className="min-w-0 flex-1 truncate text-[13px] leading-5 tracking-[-0.008em]">
                        More
                      </span>
                    </button>

                    {moreMenuOpen && (
                      <div
                        role="menu"
                        className="nexus-more-popover-in absolute top-[36px] left-0 z-50 w-[212px] overflow-hidden rounded-xl border border-[var(--plane-border-strong)] bg-[var(--plane-surface)] p-1.5 shadow-[0_18px_48px_rgba(0,0,0,0.45)]"
                      >
                        {remainingOverflowItems.length > 0 && (
                          <>
                            <div className="space-y-0.5">
                              {remainingOverflowItems.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setLastPromotedOverflowId(
                                      item.id as WorkspaceSidebarItemId,
                                    );
                                    setActiveNavScope("workspace");
                                    setMoreMenuOpen(false);
                                    onSelectSection(item.id);
                                  }}
                                  className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[var(--plane-text)] transition duration-150 hover:bg-[var(--plane-hover)] active:scale-[0.98]"
                                >
                                  <span className="text-[var(--plane-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--plane-accent-text)]">
                                    {item.icon}
                                  </span>
                                  <span>{item.label}</span>
                                </button>
                              ))}
                            </div>
                            <div className="my-1.5 border-t border-[var(--plane-border)]" />
                          </>
                        )}

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setMoreMenuOpen(false);
                            onOpenCustomizeSidebar();
                          }}
                          className="group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-[var(--plane-text)] transition duration-150 hover:bg-[var(--plane-hover)] active:scale-[0.98]"
                        >
                          <CustomizeIcon className="size-4 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
                          <span>Customize sidebar...</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-0.5 border-t border-[var(--plane-border)] pt-2.5">
              {[
                ...workspaceItems,
                ...(activeOverflowItem ? [activeOverflowItem] : []),
              ].map((item) => {
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectSection(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    className={`flex h-8 w-full items-center justify-center rounded-lg transition ${
                      item.id === activeOverflowItem?.id
                        ? "nexus-sidebar-slot-in"
                        : ""
                    } ${
                      active
                        ? "bg-[var(--plane-elevated)] text-[var(--plane-accent-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                        : "text-[var(--plane-text-muted)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                    }`}
                  >
                    {item.icon}
                  </button>
                );
              })}
            </div>
          )}

          {/* Section 3: Your Teams Tree with Architectural Connector */}
          {prefs.showTeamsTree && !collapsed && (
            <div className="space-y-1 border-t border-[var(--plane-border)]/70 pt-3">
              <button
                type="button"
                onClick={() => setTeamsGroupOpen((prev) => !prev)}
                className="group flex w-full items-center justify-between rounded-md px-2.5 py-1 text-left text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--plane-text-muted)] transition hover:text-[var(--plane-text-secondary)]"
              >
                <span>Your teams</span>
                <ChevronDownIcon
                  className={`size-3 transition-transform duration-150 ${
                    teamsGroupOpen ? "rotate-0" : "-rotate-90"
                  }`}
                />
              </button>

              {teamsGroupOpen && (
                <div className="space-y-0.5">
                  <button
                    type="button"
                    onClick={() => setPrimaryTeamOpen((prev) => !prev)}
                    className="group flex h-8 w-full items-center gap-2 rounded-lg px-2.5 text-left transition hover:bg-[var(--plane-hover)]"
                  >
                    <TeamIdentityBadge
                      size="xs"
                      className="group-hover:bg-rose-500/[0.22]"
                    />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--plane-text)]">
                      {userName}
                    </span>
                    <span className="shrink-0 rounded bg-[var(--plane-canvas)] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[var(--plane-text-muted)] ring-1 ring-inset ring-[var(--plane-border)]">
                      NEX
                    </span>
                    <ChevronDownIcon
                      className={`size-3 shrink-0 text-[var(--plane-text-muted)] transition-transform duration-150 ${
                        primaryTeamOpen ? "rotate-0" : "-rotate-90"
                      }`}
                    />
                  </button>

                  <div className="collapsible-grid" data-open={primaryTeamOpen}>
                    <div className="collapsible-inner">
                      <div className="ml-[18px] space-y-0.5 border-l border-[var(--plane-border)] py-0.5 pl-2.5">
                        {teamItems.map((item) => {
                          const active =
                            item.id === "work_items" ||
                            item.id === "team_home" ||
                            item.id === "team_projects" ||
                            item.id === "team_views"
                              ? activeSection === item.id
                              : activeSection === item.id &&
                                activeNavScope === "team";
                          return (
                            <button
                              key={`team-${item.id}`}
                              type="button"
                              onClick={() => {
                                setActiveNavScope("team");
                                onSelectSection(item.id);
                              }}
                              className={`group relative flex h-[30px] w-full items-center gap-2 rounded-md px-2 text-left transition duration-150 ${
                                active
                                  ? "bg-[var(--plane-elevated)] font-medium text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                                  : "font-normal text-[var(--plane-text-secondary)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                              }`}
                            >
                              {active && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-y-1.5 left-0 w-[2px] rounded-r-full bg-[var(--plane-accent)]"
                                />
                              )}
                              <span
                                className={
                                  active
                                    ? "text-[var(--plane-accent-text)]"
                                    : "text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]"
                                }
                              >
                                {item.icon}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-[12.5px] leading-5 tracking-[-0.006em]">
                                {item.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </nav>

        {/* Signature Nexus Bottom Profile & Utility Dock */}
        <div
          ref={helpRef}
          className={`relative shrink-0 border-t border-[var(--plane-border)] bg-[var(--plane-sidebar)] ${
            collapsed ? "space-y-1.5 px-2 py-2.5" : "space-y-2 p-2.5"
          }`}
        >
          <HelpResourcesPopover
            open={helpMenuOpen}
            collapsed={collapsed}
            apiOnline={apiOnline}
            onClose={() => setHelpMenuOpen(false)}
            onOpenModal={onOpenHelpModal}
            onOpenSettings={() => onSelectSection("settings")}
          />

          {!collapsed ? (
            <>
              {/* Quick Utility Bar: Invite | Settings | Theme | Help (?) */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onOpenInvitePeople}
                  className="group flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md border border-[var(--plane-border)] bg-[var(--plane-canvas)]/70 px-2 text-[11.5px] font-medium text-[var(--plane-text-secondary)] transition hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-surface)] hover:text-[var(--plane-text)]"
                >
                  <UserPlusIcon className="size-3.5 text-[var(--plane-text-muted)] transition group-hover:text-[var(--plane-text)]" />
                  <span>Invite</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSelectSection("settings")}
                  className={`group flex h-7 flex-1 items-center justify-center gap-1.5 rounded-md border px-2 text-[11.5px] font-medium transition ${
                    activeSection === "settings"
                      ? "border-[var(--plane-accent)]/40 bg-[var(--plane-accent-soft)] text-[var(--plane-accent-text)]"
                      : "border-[var(--plane-border)] bg-[var(--plane-canvas)]/70 text-[var(--plane-text-secondary)] hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-surface)] hover:text-[var(--plane-text)]"
                  }`}
                >
                  <SettingsIcon
                    className={`size-3.5 transition ${
                      activeSection === "settings"
                        ? "text-[var(--plane-accent-text)]"
                        : "text-[var(--plane-text-muted)] group-hover:text-[var(--plane-text)]"
                    }`}
                  />
                  <span>Settings</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  title={
                    theme === "dark"
                      ? "Switch to light theme"
                      : "Switch to dark theme"
                  }
                  aria-label="Toggle color theme"
                  className="flex size-7 shrink-0 items-center justify-center rounded-md border border-[var(--plane-border)] bg-[var(--plane-canvas)]/70 text-[var(--plane-text-muted)] transition hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-surface)] hover:text-[var(--plane-text)]"
                >
                  {theme === "dark" ? (
                    <SunIcon className="size-3.5" />
                  ) : (
                    <MoonIcon className="size-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setHelpMenuOpen((prev) => !prev)}
                  title="Help, shortcuts & what's new (⌘/)"
                  aria-label="Help and what's new"
                  aria-expanded={helpMenuOpen}
                  aria-haspopup="menu"
                  className={`flex size-7 shrink-0 items-center justify-center rounded-md border transition ${
                    helpMenuOpen
                      ? "border-[var(--plane-accent)]/45 bg-[var(--plane-accent-soft)] text-[var(--plane-accent-text)]"
                      : "border-[var(--plane-border)] bg-[var(--plane-canvas)]/70 text-[var(--plane-text-muted)] hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-surface)] hover:text-[var(--plane-text)]"
                  }`}
                >
                  <HelpQuestionIcon className="size-3.5" />
                </button>
              </div>

              {/* Sleek Account & Session Profile Pill */}
              <button
                type="button"
                onClick={onOpenAuth}
                aria-label="Account and workspace sessions"
                className="group flex w-full items-center gap-2.5 rounded-lg border border-[var(--plane-border)]/80 bg-[var(--plane-canvas)]/60 px-2 py-1.5 text-left transition duration-150 hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-surface)]"
              >
                <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--plane-elevated)] text-[10.5px] font-semibold text-[var(--plane-text)] ring-1 ring-[var(--plane-border-strong)]">
                  {userInitials}
                  {authState && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full bg-emerald-500 ring-2 ring-[var(--plane-sidebar)]"
                    />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium leading-tight text-[var(--plane-text)]">
                    {userName}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] leading-tight text-[var(--plane-text-muted)]">
                    {userEmail ?? `Nexus ${APP_VERSION}`}
                  </p>
                </div>
                <ChevronRightIcon className="size-3.5 shrink-0 text-[var(--plane-text-muted)] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--plane-text)]" />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onToggleTheme}
                title={
                  theme === "dark"
                    ? "Switch to light theme"
                    : "Switch to dark theme"
                }
                aria-label="Toggle color theme"
                className="flex h-8 w-full items-center justify-center rounded-lg text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
              >
                {theme === "dark" ? (
                  <SunIcon className="size-4" />
                ) : (
                  <MoonIcon className="size-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onOpenInvitePeople}
                title="Invite people"
                aria-label="Invite people"
                className="flex h-8 w-full items-center justify-center rounded-lg text-[var(--plane-text-muted)] transition hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
              >
                <UserPlusIcon className="size-4" />
              </button>

              <button
                type="button"
                onClick={() => onSelectSection("settings")}
                title="Settings (G then K)"
                aria-label="Settings"
                className={`flex h-8 w-full items-center justify-center rounded-lg transition ${
                  activeSection === "settings"
                    ? "bg-[var(--plane-elevated)] text-[var(--plane-accent-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                    : "text-[var(--plane-text-muted)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                }`}
              >
                <SettingsIcon className="size-4" />
              </button>

              <button
                type="button"
                onClick={() => setHelpMenuOpen((prev) => !prev)}
                title="Help, shortcuts & what's new (⌘/)"
                aria-label="Help and what's new"
                aria-expanded={helpMenuOpen}
                aria-haspopup="menu"
                className={`flex h-8 w-full items-center justify-center rounded-lg transition ${
                  helpMenuOpen
                    ? "bg-[var(--plane-elevated)] text-[var(--plane-accent-text)] ring-1 ring-inset ring-[var(--plane-border)]"
                    : "text-[var(--plane-text-muted)] hover:bg-[var(--plane-hover)] hover:text-[var(--plane-text)]"
                }`}
              >
                <HelpQuestionIcon className="size-4" />
              </button>

              <button
                type="button"
                onClick={onOpenAuth}
                title={`${userName} · Account & sessions`}
                aria-label="Account and sessions"
                className="relative mx-auto flex size-8 items-center justify-center rounded-full bg-[var(--plane-elevated)] text-[11px] font-semibold text-[var(--plane-text)] ring-1 ring-[var(--plane-border-strong)] transition hover:ring-[var(--plane-accent)]"
              >
                {userInitials}
                {authState && (
                  <span
                    aria-hidden="true"
                    className="absolute right-0 bottom-0 size-2 rounded-full bg-emerald-500 ring-2 ring-[var(--plane-sidebar)]"
                  />
                )}
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}
