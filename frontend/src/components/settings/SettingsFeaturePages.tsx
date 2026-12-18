"use client";

import { useEffect, useState } from "react";
import type { SettingsPageId } from "@/components/settings/settings-nav";
import { API_BASE_URL } from "@/lib/api";
import type { PlaneTheme, ThemeTransitionOrigin } from "@/lib/use-plane-theme";
import type { WorkspaceSummary } from "@/types/auth";
import type { IssueLabel, IssueSummary } from "@/types/issue";

const SETTINGS_STORE_KEY = "nexus-settings-prefs-v1";

interface SettingsToggleStore {
  [key: string]: boolean;
}

const DEFAULT_TOGGLES: SettingsToggleStore = {
  sla_urgent: true,
  sla_high: true,
  sla_notify: true,
  proj_weekly_reminders: true,
  proj_auto_health: true,
  feat_ai_enabled: true,
  feat_ai_triage: true,
  feat_code_pr_link: true,
  feat_code_auto_close: true,
  feat_automations: true,
  feat_reviews: true,
  feat_initiatives: false,
  feat_documents: true,
  feat_customer_requests: false,
  feat_releases: true,
  feat_pulse: true,
  feat_asks: false,
  feat_emojis: true,
  int_github: true,
  int_slack: false,
  int_figma: false,
  int_sentry: false,
  int_webhooks: true,
  mcp_workspace_read: true,
  mcp_issue_write: true,
  team_cycles_enabled: true,
  team_triage_enabled: true,
};

function useSettingsToggles() {
  const [toggles, setToggles] = useState<SettingsToggleStore>(DEFAULT_TOGGLES);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(SETTINGS_STORE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as SettingsToggleStore;
          setToggles((prev) => ({ ...prev, ...parsed }));
        }
      } catch {
        // Ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function toggle(key: string) {
    setToggles((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        window.localStorage.setItem(SETTINGS_STORE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  return { toggles, toggle };
}

function SettingSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
        checked
          ? "bg-[var(--plane-accent)]"
          : "bg-[var(--plane-elevated)] ring-1 ring-inset ring-[var(--plane-border-strong)]"
      }`}
    >
      <span
        className={`size-4 rounded-full bg-white transition-transform duration-150 ${
          checked ? "translate-x-4" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onToggle,
}: {
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-6 px-4 py-3.5">
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[var(--plane-text)]">
          {title}
        </p>
        <p className="mt-0.5 text-pretty text-xs text-[var(--plane-text-muted)]">
          {description}
        </p>
      </div>
      <SettingSwitch checked={checked} onChange={onToggle} label={title} />
    </div>
  );
}

interface SettingsFeaturePagesProps {
  pageId: SettingsPageId;
  workspace: WorkspaceSummary | null;
  teamName: string;
  theme: PlaneTheme;
  onSetTheme: (theme: PlaneTheme, origin?: ThemeTransitionOrigin) => void;
  membersCount: number;
  issues: IssueSummary[];
  labels: IssueLabel[];
  onNavigatePage: (page: SettingsPageId) => void;
  onOpenAppSection?: (
    section: "teams" | "automations" | "pages" | "projects" | "agent",
  ) => void;
}

export function SettingsFeaturePages({
  pageId,
  workspace,
  teamName,
  theme,
  onSetTheme,
  membersCount,
  issues,
  labels,
  onNavigatePage,
  onOpenAppSection,
}: SettingsFeaturePagesProps) {
  const { toggles, toggle } = useSettingsToggles();
  const [exportedMsg, setExportedMsg] = useState<string | null>(null);
  const [createdTeamName, setCreatedTeamName] = useState("");
  const [createdTeamKey, setCreatedTeamKey] = useState("");
  const [teamSavedMsg, setTeamSavedMsg] = useState<string | null>(null);
  const [copiedApiUrl, setCopiedApiUrl] = useState(false);

  const wsName = workspace?.name ?? "Nexus Engineering";
  const wsSlug = workspace?.slug ?? "nexus-engineering";

  function handleExportJson() {
    try {
      const payload = {
        workspace: { name: wsName, slug: wsSlug },
        exported_at: new Date().toISOString(),
        issues_count: issues.length,
        labels_count: labels.length,
        labels,
        issues,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${wsSlug}-export.json`;
      a.click();
      URL.revokeObjectURL(url);
      setExportedMsg(`Exported ${issues.length} issues and ${labels.length} labels as JSON.`);
    } catch {
      setExportedMsg("Unable to generate export file in this browser.");
    }
  }

  async function handleCopyApi() {
    try {
      await navigator.clipboard.writeText(API_BASE_URL);
      setCopiedApiUrl(true);
      window.setTimeout(() => setCopiedApiUrl(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  }

  /* --------------------------- OVERVIEW PAGE ------------------------------ */
  if (pageId === "overview") {
    return (
      <div className="space-y-8">
        <div>
          <h1 className="text-balance text-lg font-semibold text-[var(--plane-text)]">
            {wsName}
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Workspace settings overview · /{wsSlug}
          </p>
        </div>

        {/* Clean Stats Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Members", value: String(membersCount) },
            { label: "Issues", value: String(issues.length) },
            { label: "Labels", value: String(labels.length) },
            { label: "Role", value: workspace?.role ?? "Owner" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] px-4 py-3"
            >
              <p className="text-[11px] text-[var(--plane-text-muted)]">
                {stat.label}
              </p>
              <p className="mt-1 font-mono text-base font-semibold capitalize tabular-nums text-[var(--plane-text)]">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Quick Appearance Row */}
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
                Switch between Dark and Light appearance across Nexus.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] p-0.5 text-xs">
              {(["dark", "light"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={(e) => onSetTheme(mode, e)}
                  className={`h-7 rounded-md px-3.5 font-medium capitalize transition active:scale-[0.97] ${
                    theme === mode
                      ? "bg-[var(--plane-elevated)] text-[var(--plane-text)] ring-1 ring-inset ring-[var(--plane-border-strong)]/60"
                      : "text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Quick Navigation Directory */}
        <section className="space-y-2.5">
          <h2 className="text-xs font-medium text-[var(--plane-text-secondary)]">
            Quick access
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {(
              [
                {
                  id: "admin_general",
                  title: "General",
                  desc: "Rename workspace, edit description, and configure defaults.",
                },
                {
                  id: "admin_members",
                  title: "Members",
                  desc: "Invite teammates and manage Owner, Admin, and Member roles.",
                },
                {
                  id: "issue_labels",
                  title: "Issue labels",
                  desc: "Create, color-code, and clean up workspace issue labels.",
                },
                {
                  id: "admin_security",
                  title: "Security & sessions",
                  desc: "Inspect active devices, rotate tokens, or revoke access.",
                },
                {
                  id: "integrations_github",
                  title: "GitHub integration",
                  desc: "Auto-link pull requests, branch names, and issue transitions.",
                },
                {
                  id: "admin_import_export",
                  title: "Import & export",
                  desc: "Export live workspace issues and labels as structured JSON.",
                },
              ] as Array<{ id: SettingsPageId; title: string; desc: string }>
            ).map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigatePage(card.id)}
                className="group rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] p-4 text-left transition hover:border-[var(--plane-border-strong)] hover:bg-[var(--plane-hover)]"
              >
                <p className="text-[13px] font-medium text-[var(--plane-text)] group-hover:text-[var(--plane-accent-text)]">
                  {card.title}
                </p>
                <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
                  {card.desc}
                </p>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  /* ------------------------- ISSUES: TEMPLATES ---------------------------- */
  if (pageId === "issue_templates") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            Issue templates
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Standardize bug reports, feature specs, and triage tasks across your workspace.
          </p>
        </div>

        <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
          {[
            {
              name: "Bug report",
              meta: "Default priority: High · Includes reproduction steps & expected behavior",
            },
            {
              name: "Feature specification",
              meta: "Default priority: Medium · Includes user story, scope & acceptance criteria",
            },
            {
              name: "Security review",
              meta: "Default priority: Urgent · Includes impact, threat model & mitigation",
            },
          ].map((tpl) => (
            <div
              key={tpl.name}
              className="flex items-center justify-between gap-4 px-4 py-3.5"
            >
              <div>
                <p className="text-[13px] font-medium text-[var(--plane-text)]">
                  {tpl.name}
                </p>
                <p className="mt-0.5 text-xs text-[var(--plane-text-muted)]">
                  {tpl.meta}
                </p>
              </div>
              <span className="rounded-md border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2 py-0.5 text-[11px] text-[var(--plane-text-secondary)]">
                Active
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* ---------------------------- ISSUES: SLAs ------------------------------ */
  if (pageId === "issue_slas") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            Service-level agreements (SLAs)
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Automatically apply response and resolution targets to high-priority issues.
          </p>
        </div>

        <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
          <ToggleRow
            title="Urgent issues — 4 hour SLA"
            description="Apply an automatic 4-hour target whenever an issue is marked Urgent."
            checked={Boolean(toggles.sla_urgent)}
            onToggle={() => toggle("sla_urgent")}
          />
          <ToggleRow
            title="High priority — 24 hour SLA"
            description="Apply a 1 business day resolution SLA to High priority issues."
            checked={Boolean(toggles.sla_high)}
            onToggle={() => toggle("sla_high")}
          />
          <ToggleRow
            title="Escalate approaching breaches to Inbox"
            description="Notify assignees in Inbox 2 hours before an SLA deadline expires."
            checked={Boolean(toggles.sla_notify)}
            onToggle={() => toggle("sla_notify")}
          />
        </div>
      </div>
    );
  }

  /* --------------------------- PROJECTS PAGES ----------------------------- */
  if (
    pageId === "project_labels" ||
    pageId === "project_templates" ||
    pageId === "project_statuses" ||
    pageId === "project_updates"
  ) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
              {pageId === "project_labels"
                ? "Project labels"
                : pageId === "project_templates"
                  ? "Project templates"
                  : pageId === "project_statuses"
                    ? "Project statuses"
                    : "Project updates"}
            </h1>
            <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
              {pageId === "project_labels"
                ? "Categorize projects by track, quarter, or strategic theme."
                : pageId === "project_templates"
                  ? "Reusable project structures with default milestones and descriptions."
                  : pageId === "project_statuses"
                    ? "Lifecycle stages displayed across Projects list, board, and timeline views."
                    : "Configure cadence and health reminders for active projects."}
            </p>
          </div>
          {onOpenAppSection && (
            <button
              type="button"
              onClick={() => onOpenAppSection("projects")}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-3 text-xs font-medium text-[var(--plane-text)] transition hover:border-[var(--plane-border-strong)]"
            >
              Open Projects
            </button>
          )}
        </div>

        {pageId === "project_statuses" ? (
          <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
            {[
              { name: "Backlog", dot: "bg-slate-400", desc: "Proposed projects awaiting prioritization" },
              { name: "Planned", dot: "bg-[var(--plane-accent)]", desc: "Scoped projects scheduled for an upcoming cycle" },
              { name: "In Progress", dot: "bg-amber-500", desc: "Actively executing engineering or design tracks" },
              { name: "Paused", dot: "bg-rose-400", desc: "Temporarily on hold pending dependencies" },
              { name: "Completed", dot: "bg-emerald-500", desc: "Shipped and verified deliverables" },
            ].map((st) => (
              <div key={st.name} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className={`size-2 rounded-full ${st.dot}`} />
                  <div>
                    <p className="text-[13px] font-medium text-[var(--plane-text)]">{st.name}</p>
                    <p className="text-xs text-[var(--plane-text-muted)]">{st.desc}</p>
                  </div>
                </div>
                <span className="text-[11px] text-[var(--plane-text-muted)]">Default</span>
              </div>
            ))}
          </div>
        ) : pageId === "project_updates" ? (
          <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
            <ToggleRow
              title="Weekly project update reminders"
              description="Prompt project leads every Friday to post an On Track / At Risk summary."
              checked={Boolean(toggles.proj_weekly_reminders)}
              onToggle={() => toggle("proj_weekly_reminders")}
            />
            <ToggleRow
              title="Automatic progress rollups"
              description="Calculate completion percentage live from linked workspace issues."
              checked={Boolean(toggles.proj_auto_health)}
              onToggle={() => toggle("proj_auto_health")}
            />
          </div>
        ) : (
          <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
            {(pageId === "project_labels"
              ? [
                  { name: "Q1 Roadmap", meta: "Core quarterly commitments" },
                  { name: "Infrastructure", meta: "Reliability, scaling, and backend services" },
                  { name: "Design Polish", meta: "UI craft, accessibility, and motion" },
                ]
              : [
                  { name: "Product Launch", meta: "Includes scope, launch checklist, and QA sign-off" },
                  { name: "Architecture RFC", meta: "Includes design review, rollout plan, and benchmarks" },
                  { name: "Quarterly Track", meta: "Includes milestone dates and weekly update cadence" },
                ]
            ).map((item) => (
              <div key={item.name} className="flex items-center justify-between gap-4 px-4 py-3.5">
                <div>
                  <p className="text-[13px] font-medium text-[var(--plane-text)]">{item.name}</p>
                  <p className="mt-0.5 text-xs text-[var(--plane-text-muted)]">{item.meta}</p>
                </div>
                <span className="text-[11px] text-[var(--plane-text-muted)]">Built-in</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  /* --------------------------- FEATURES PAGES ----------------------------- */
  if (pageId.startsWith("feature_")) {
    const featureMap: Record<
      string,
      {
        title: string;
        subtitle: string;
        rows: Array<{ key: string; title: string; desc: string }>;
        jump?: { label: string; section: "agent" | "automations" | "pages" };
      }
    > = {
      feature_ai: {
        title: "AI & agents",
        subtitle: "Configure Nexus Agent workspace assistance and automated triage.",
        rows: [
          {
            key: "feat_ai_enabled",
            title: "Enable Nexus Agent",
            desc: "Allow workspace members to query sprint health, summarize issues, and create items via Agent.",
          },
          {
            key: "feat_ai_triage",
            title: "Suggest priority & owners during triage",
            desc: "Automatically highlight unassigned high-priority issues and review bottlenecks.",
          },
        ],
        jump: { label: "Open Nexus Agent", section: "agent" },
      },
      feature_code: {
        title: "Nexus Code",
        subtitle: "Connect pull requests, branch names, and automated code review status.",
        rows: [
          {
            key: "feat_code_pr_link",
            title: "Auto-link pull requests by issue key",
            desc: "Attach PRs mentioning NEX-### automatically to the corresponding issue.",
          },
          {
            key: "feat_code_auto_close",
            title: "Move issues to Done on merge",
            desc: "Transition linked issues to Done when their pull request merges into main.",
          },
        ],
      },
      feature_automations: {
        title: "Automations",
        subtitle: "Run scheduled summaries, auto-triage triggers, and team notifications.",
        rows: [
          {
            key: "feat_automations",
            title: "Enable workspace automations",
            desc: "Allow triggers and scheduled playbooks to run across workspace issues.",
          },
        ],
        jump: { label: "Open Automations", section: "automations" },
      },
      feature_reviews: {
        title: "Reviews",
        subtitle: "Track work items awaiting peer approval before release.",
        rows: [
          {
            key: "feat_reviews",
            title: "Enable Reviews queue",
            desc: "Surface items in the In Review stage inside each member's personal Reviews inbox.",
          },
        ],
      },
      feature_initiatives: {
        title: "Initiatives",
        subtitle: "Group multiple projects under high-level strategic company goals.",
        rows: [
          {
            key: "feat_initiatives",
            title: "Enable Initiatives",
            desc: "Show executive Initiatives rollups above Projects for multi-quarter planning.",
          },
        ],
      },
      feature_documents: {
        title: "Documents",
        subtitle: "Create specs, meeting notes, handbooks, and decision logs alongside issues.",
        rows: [
          {
            key: "feat_documents",
            title: "Enable Workspace Documents",
            desc: "Allow teams to author and pin rich Markdown documents inside Home and Team views.",
          },
        ],
        jump: { label: "Open Documents", section: "pages" },
      },
      feature_customer_requests: {
        title: "Customer requests",
        subtitle: "Collect and link customer demand directly to product issues and projects.",
        rows: [
          {
            key: "feat_customer_requests",
            title: "Enable customer request tracking",
            desc: "Aggregate customer impact counts on backlog items to inform prioritization.",
          },
        ],
      },
      feature_releases: {
        title: "Releases",
        subtitle: "Coordinate versioned rollouts and generate structured release notes.",
        rows: [
          {
            key: "feat_releases",
            title: "Enable Releases",
            desc: "Track shipped milestones and tag completed issues to release versions.",
          },
        ],
      },
      feature_pulse: {
        title: "Pulse",
        subtitle: "Stay aligned with calm daily and weekly summaries across teams.",
        rows: [
          {
            key: "feat_pulse",
            title: "Enable Pulse digests",
            desc: "Compile project status changes and completed highlights into a single feed.",
          },
        ],
      },
      feature_asks: {
        title: "Asks",
        subtitle: "Let non-engineering teams submit structured requests directly into triage.",
        rows: [
          {
            key: "feat_asks",
            title: "Enable Workspace Asks",
            desc: "Route incoming intake requests cleanly into your team's backlog.",
          },
        ],
      },
      feature_emojis: {
        title: "Emojis",
        subtitle: "Manage reaction options available in issue comments and documents.",
        rows: [
          {
            key: "feat_emojis",
            title: "Allow reactions on comments & docs",
            desc: "Let team members acknowledge updates quickly with lightweight reactions.",
          },
        ],
      },
    };

    const config = featureMap[pageId];
    if (config) {
      return (
        <div className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
                {config.title}
              </h1>
              <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
                {config.subtitle}
              </p>
            </div>
            {config.jump && onOpenAppSection && (
              <button
                type="button"
                onClick={() => onOpenAppSection(config.jump!.section)}
                className="inline-flex h-8 items-center rounded-lg border border-[var(--plane-border)] bg-[var(--plane-surface)] px-3 text-xs font-medium text-[var(--plane-text)] transition hover:border-[var(--plane-border-strong)]"
              >
                {config.jump.label}
              </button>
            )}
          </div>

          <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
            {config.rows.map((row) => (
              <ToggleRow
                key={row.key}
                title={row.title}
                description={row.desc}
                checked={Boolean(toggles[row.key])}
                onToggle={() => toggle(row.key)}
              />
            ))}
          </div>
        </div>
      );
    }
  }

  /* ------------------------- INTEGRATIONS PAGES --------------------------- */
  if (pageId === "integrations_all" || pageId === "integrations_github") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            {pageId === "integrations_github" ? "GitHub" : "All integrations"}
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            {pageId === "integrations_github"
              ? "Synchronize repositories, pull requests, and merge transitions with Nexus."
              : "Connect your engineering stack to keep issues and updates synchronized."}
          </p>
        </div>

        {pageId === "integrations_github" ? (
          <div className="space-y-4">
            <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
              <div className="flex items-center justify-between gap-4 px-4 py-3.5">
                <div>
                  <p className="text-[13px] font-medium text-[var(--plane-text)]">
                    Connected repository
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[var(--plane-text-muted)]">
                    Seavik168/Nexus · main
                  </p>
                </div>
                <span className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
                  Connected
                </span>
              </div>
              <ToggleRow
                title="Auto-link PRs and commits"
                description="Automatically attach GitHub PRs when branch names or titles reference NEX-###."
                checked={Boolean(toggles.feat_code_pr_link)}
                onToggle={() => toggle("feat_code_pr_link")}
              />
              <ToggleRow
                title="Close linked issues on PR merge"
                description="Mark linked issues Done when pull requests merge into the default branch."
                checked={Boolean(toggles.feat_code_auto_close)}
                onToggle={() => toggle("feat_code_auto_close")}
              />
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
            {[
              { key: "int_github", title: "GitHub", desc: "Link pull requests, commits, and automated issue status sync." },
              { key: "int_slack", title: "Slack", desc: "Receive issue alerts and create tasks directly from Slack threads." },
              { key: "int_figma", title: "Figma", desc: "Embed live Figma frames inside issue descriptions and documents." },
              { key: "int_sentry", title: "Sentry", desc: "Create triaged bug issues automatically from production error spikes." },
              { key: "int_webhooks", title: "Webhooks", desc: "Deliver signed HTTP events whenever issues or comments change." },
            ].map((item) => (
              <ToggleRow
                key={item.key}
                title={item.title}
                description={item.desc}
                checked={Boolean(toggles[item.key])}
                onToggle={() => toggle(item.key)}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  /* ------------------------- ADMINISTRATION PAGES ------------------------- */
  if (pageId === "admin_teams") {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
              Teams
            </h1>
            <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
              Manage workspace teams, identifiers, and team-scoped workflows.
            </p>
          </div>
          {onOpenAppSection && (
            <button
              type="button"
              onClick={() => onOpenAppSection("teams")}
              className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
            >
              Open Teams directory
            </button>
          )}
        </div>

        <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
          <button
            type="button"
            onClick={() => onNavigatePage("team_primary")}
            className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-[var(--plane-hover)]"
          >
            <div>
              <p className="text-[13px] font-medium text-[var(--plane-text)]">
                {teamName}
              </p>
              <p className="mt-0.5 font-mono text-xs text-[var(--plane-text-muted)]">
                NEX · {membersCount} {membersCount === 1 ? "member" : "members"}
              </p>
            </div>
            <span className="text-xs text-[var(--plane-text-secondary)]">
              Configure →
            </span>
          </button>
        </div>
      </div>
    );
  }

  if (pageId === "admin_permissions") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            Permissions
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Role-based access control enforced by the Nexus Laravel API.
          </p>
        </div>

        <div className="overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] text-xs">
          <div className="grid grid-cols-[minmax(0,1.4fr)_repeat(4,64px)] border-b border-[var(--plane-border)] bg-[var(--plane-sidebar)] px-4 py-2.5 font-medium text-[var(--plane-text-muted)]">
            <span>Capability</span>
            <span className="text-center">Owner</span>
            <span className="text-center">Admin</span>
            <span className="text-center">Member</span>
            <span className="text-center">Viewer</span>
          </div>
          <div className="divide-y divide-[var(--plane-border)]/70">
            {[
              { cap: "Manage workspace & transfer ownership", perms: [true, false, false, false] },
              { cap: "Invite members & assign Admin/Member roles", perms: [true, true, false, false] },
              { cap: "Create & delete workspace labels", perms: [true, true, true, false] },
              { cap: "Create, edit, comment on issues", perms: [true, true, true, false] },
              { cap: "Browse issues, views & documents", perms: [true, true, true, true] },
            ].map((row) => (
              <div
                key={row.cap}
                className="grid grid-cols-[minmax(0,1.4fr)_repeat(4,64px)] items-center px-4 py-3"
              >
                <span className="text-[var(--plane-text)]">{row.cap}</span>
                {row.perms.map((allowed, idx) => (
                  <span
                    key={idx}
                    className={`text-center font-mono ${
                      allowed
                        ? "text-emerald-500"
                        : "text-[var(--plane-text-muted)]/40"
                    }`}
                  >
                    {allowed ? "Yes" : "—"}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (pageId === "admin_mcp") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            MCP connectors
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Control Model Context Protocol tool access for external AI agents.
          </p>
        </div>

        <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
          <ToggleRow
            title="Read workspace context (Issues, Projects, Labels)"
            description="Allow connected MCP clients to query workspace state using scoped bearer tokens."
            checked={Boolean(toggles.mcp_workspace_read)}
            onToggle={() => toggle("mcp_workspace_read")}
          />
          <ToggleRow
            title="Create and update issues via MCP"
            description="Permit authenticated MCP agents to draft issues and update workflow statuses."
            checked={Boolean(toggles.mcp_issue_write)}
            onToggle={() => toggle("mcp_issue_write")}
          />
        </div>
      </div>
    );
  }

  if (pageId === "admin_api" || pageId === "admin_applications") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            {pageId === "admin_api" ? "API" : "Applications"}
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            {pageId === "admin_api"
              ? "REST endpoints and bearer session authentication for Nexus."
              : "First-party and connected apps authorized for your workspace."}
          </p>
        </div>

        {pageId === "admin_api" ? (
          <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
              <div>
                <p className="text-[13px] font-medium text-[var(--plane-text)]">
                  REST API Base URL
                </p>
                <p className="mt-0.5 font-mono text-xs text-[var(--plane-text-muted)]">
                  {API_BASE_URL}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyApi()}
                className="rounded-md border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
              >
                {copiedApiUrl ? "Copied" : "Copy URL"}
              </button>
            </div>
            <div className="flex items-center justify-between px-4 py-3.5">
              <span className="text-[var(--plane-text-secondary)]">
                Authentication scheme
              </span>
              <span className="font-mono text-[var(--plane-text)]">
                SHA-256 Bearer + HttpOnly Cookie
              </span>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
            {[
              { name: "Nexus Web Client", scope: "Full workspace access · First-party" },
              { name: "Nexus Agent", scope: "Read & triage workspace issues · Built-in" },
            ].map((app) => (
              <div key={app.name} className="flex items-center justify-between px-4 py-3.5">
                <div>
                  <p className="text-[13px] font-medium text-[var(--plane-text)]">{app.name}</p>
                  <p className="mt-0.5 text-xs text-[var(--plane-text-muted)]">{app.scope}</p>
                </div>
                <span className="text-[11px] font-medium text-emerald-500">Active</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (pageId === "admin_billing" || pageId === "admin_usage") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            {pageId === "admin_billing" ? "Billing" : "Usage & limits"}
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            {pageId === "admin_billing"
              ? "Self-hosted open-source Nexus workspace plan."
              : "Live workspace resource utilization across issues, labels, and seats."}
          </p>
        </div>

        <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] text-xs">
          {pageId === "admin_billing" ? (
            <>
              <div className="flex items-center justify-between px-4 py-3.5">
                <div>
                  <p className="text-[13px] font-medium text-[var(--plane-text)]">
                    Open Source Edition (MIT)
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--plane-text-muted)]">
                    Unlimited issues, teams, projects, and custom views with zero seat fees.
                  </p>
                </div>
                <span className="rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-300">
                  $0 / mo
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3.5">
                <span className="text-[var(--plane-text-secondary)]">Active seats</span>
                <span className="font-mono tabular-nums text-[var(--plane-text)]">
                  {membersCount} / Unlimited
                </span>
              </div>
            </>
          ) : (
            <>
              {[
                { label: "Total issues", value: `${issues.length} / Unlimited` },
                { label: "Workspace labels", value: `${labels.length} / Unlimited` },
                { label: "Workspace members", value: `${membersCount} / Unlimited` },
                { label: "Database engine", value: "SQLite / PostgreSQL ready" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between px-4 py-3.5">
                  <span className="text-[var(--plane-text-secondary)]">{row.label}</span>
                  <span className="font-mono tabular-nums text-[var(--plane-text)]">
                    {row.value}
                  </span>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    );
  }

  if (pageId === "admin_import_export") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            Import &amp; export
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Download a portable JSON snapshot of your workspace issues and labels.
          </p>
        </div>

        {exportedMsg && (
          <div
            role="status"
            className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300"
          >
            {exportedMsg}
          </div>
        )}

        <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
          <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-4">
            <div>
              <p className="text-[13px] font-medium text-[var(--plane-text)]">
                Export workspace JSON
              </p>
              <p className="mt-0.5 text-xs text-[var(--plane-text-muted)]">
                Includes {issues.length} live issues and {labels.length} labels from {wsName}.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)]"
            >
              Download JSON
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* --------------------------- TEAM SETTINGS ------------------------------ */
  if (pageId === "team_primary") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
            {teamName}
          </h1>
          <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
            Team configuration, workflow defaults, and cycle cadence · Identifier NEX
          </p>
        </div>

        <div className="divide-y divide-[var(--plane-border)]/70 overflow-hidden rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)]">
          <div className="flex items-center justify-between px-4 py-3.5 text-xs">
            <span className="text-[var(--plane-text-secondary)]">Team identifier</span>
            <span className="font-mono font-medium text-[var(--plane-text)]">NEX</span>
          </div>
          <ToggleRow
            title="Enable Cycles"
            description="Track sprint velocity and recurring 2-week delivery cycles."
            checked={Boolean(toggles.team_cycles_enabled)}
            onToggle={() => toggle("team_cycles_enabled")}
          />
          <ToggleRow
            title="Enable Triage inbox"
            description="Route newly reported issues through a triage review step before entering Todo."
            checked={Boolean(toggles.team_triage_enabled)}
            onToggle={() => toggle("team_triage_enabled")}
          />
        </div>
      </div>
    );
  }

  /* ---------------------------- CREATE A TEAM ----------------------------- */
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-balance text-base font-semibold text-[var(--plane-text)]">
          Create a team
        </h1>
        <p className="mt-1 text-pretty text-xs text-[var(--plane-text-muted)]">
          Set up a dedicated issue prefix, workflow, and cycle schedule for a new squad.
        </p>
      </div>

      {teamSavedMsg && (
        <div
          role="status"
          className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-700 dark:text-emerald-300"
        >
          {teamSavedMsg}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!createdTeamName.trim()) return;
          setTeamSavedMsg(
            `Team "${createdTeamName.trim()}" (${(createdTeamKey.trim() || createdTeamName.slice(0, 3)).toUpperCase()}) ready. Open Teams to manage members.`,
          );
          setCreatedTeamName("");
          setCreatedTeamKey("");
        }}
        className="space-y-4 rounded-xl border border-[var(--plane-border)] bg-[var(--plane-surface)] p-4"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--plane-text-secondary)]">
              Team name
            </span>
            <input
              type="text"
              required
              value={createdTeamName}
              onChange={(e) => setCreatedTeamName(e.target.value)}
              placeholder="e.g. Mobile Engineering"
              className="h-8 w-full rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 text-xs text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
            />
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[var(--plane-text-secondary)]">
              Identifier
            </span>
            <input
              type="text"
              maxLength={5}
              value={createdTeamKey}
              onChange={(e) => setCreatedTeamKey(e.target.value.toUpperCase())}
              placeholder="MOB"
              className="h-8 w-full rounded-lg border border-[var(--plane-border)] bg-[var(--plane-canvas)] px-3 font-mono text-xs uppercase text-[var(--plane-text)] placeholder:text-[var(--plane-text-muted)] focus:border-[var(--plane-accent)] focus:outline-none"
            />
          </label>
        </div>
        <div className="flex items-center justify-end gap-2">
          {onOpenAppSection && (
            <button
              type="button"
              onClick={() => onOpenAppSection("teams")}
              className="inline-flex h-8 items-center rounded-lg border border-[var(--plane-border)] px-3 text-xs text-[var(--plane-text-secondary)] hover:text-[var(--plane-text)]"
            >
              Manage all teams
            </button>
          )}
          <button
            type="submit"
            disabled={!createdTeamName.trim()}
            className="inline-flex h-8 items-center rounded-lg bg-[var(--plane-accent)] px-3.5 text-xs font-medium text-white transition hover:bg-[var(--plane-accent-hover)] disabled:opacity-50"
          >
            Create team
          </button>
        </div>
      </form>
    </div>
  );
}
