"use client";

import {
  AgentPlaneIcon,
  AutomationsIcon,
  BuildingIcon,
  PageDocIcon,
  PullRequestIcon,
  ShieldCheckIcon,
  TagIcon,
  TeamSquareIcon,
  UsersGroupIcon,
} from "@/components/icons/IssueIcons";

export type SettingsPageId =
  | "overview"
  // Issues
  | "issue_labels"
  | "issue_templates"
  | "issue_slas"
  // Projects
  | "project_labels"
  | "project_templates"
  | "project_statuses"
  | "project_updates"
  // Features
  | "feature_ai"
  | "feature_code"
  | "feature_automations"
  | "feature_reviews"
  | "feature_initiatives"
  | "feature_documents"
  | "feature_customer_requests"
  | "feature_releases"
  | "feature_pulse"
  | "feature_asks"
  | "feature_emojis"
  // Integrations
  | "integrations_all"
  | "integrations_github"
  // Administration
  | "admin_general"
  | "admin_teams"
  | "admin_members"
  | "admin_permissions"
  | "admin_security"
  | "admin_mcp"
  | "admin_api"
  | "admin_applications"
  | "admin_billing"
  | "admin_usage"
  | "admin_import_export"
  // Your teams
  | "team_primary"
  | "team_create";

/* --------------------- CRISP MINIMAL SETTINGS ICONS ----------------------- */

function TemplateDocIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.25 3.75A1.5 1.5 0 0 1 4.75 2.25h6.5a1.5 1.5 0 0 1 1.5 1.5v6.1a1.5 1.5 0 0 1-.44 1.06l-2.4 2.4a1.5 1.5 0 0 1-1.06.44h-4.1a1.5 1.5 0 0 1-1.5-1.5v-8.5Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 13.5v-2.75a1 1 0 0 1 1-1h2.25"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FlameSlaIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M8.6 2.1c.2 1.85-1.05 2.95-1.75 3.7-.75.8-1.6 1.7-1.6 3.3 0 2.05 1.55 3.65 3.45 3.65 1.95 0 3.3-1.5 3.3-3.5 0-1.65-.9-3.05-1.9-4.15-.15 1.05-.65 1.6-1.25 1.9.55-1.45.55-3.4-.25-4.9Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function HalfHexIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 2.1 13 5v6l-5 2.9L3 11V5l5-2.9Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M8 2.4v11.2L3.2 10.8V5.2L8 2.4Z" fill="currentColor" fillOpacity="0.4" />
    </svg>
  );
}

function UpdateChartIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2.25" y="2.5" width="11.5" height="11" rx="2.25" stroke="currentColor" strokeWidth="1.3" />
      <path d="m4.75 9.75 2.2-2.4 1.8 1.5 2.5-3.1" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AiSparkIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M8 2v12M2 8h12M3.75 3.75l8.5 8.5M12.25 3.75l-8.5 8.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function InitiativeArchIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="m5.75 11.25 2.25-5.5 2.25 5.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CustomerReqIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2.25" y="2.5" width="11.5" height="11" rx="2" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="6.25" cy="6.5" r="1.25" fill="currentColor" />
      <path d="M4.5 10.75c.35-1.05 1-1.5 1.75-1.5s1.4.45 1.75 1.5M9.5 6.5h2.25M9.5 9.25h2.25" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

function ReleaseBoxIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="2.5" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 5.25 10.6 10H5.4L8 5.25Z" fill="currentColor" />
    </svg>
  );
}

function PulseBoltIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M9.2 1.8 4 8.75h4l-1.2 5.45L12 7.25H8l1.2-5.45Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AsksNodesIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="4" r="1.75" fill="currentColor" />
      <circle cx="4.5" cy="11.5" r="1.75" fill="currentColor" />
      <circle cx="11.5" cy="11.5" r="1.75" fill="currentColor" />
      <path d="M7.2 5.6 5.3 9.9M8.8 5.6l1.9 4.3" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

function EmojiSmileIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="8" r="5.75" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="6" cy="6.75" r="0.8" fill="currentColor" />
      <circle cx="10" cy="6.75" r="0.8" fill="currentColor" />
      <path d="M5.75 9.6c.55.9 1.35 1.35 2.25 1.35s1.7-.45 2.25-1.35" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
    </svg>
  );
}

function IntegrationsGridIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" fill="currentColor" />
      <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" fill="currentColor" />
      <rect x="9" y="9" width="4.5" height="4.5" rx="1" fill="currentColor" />
      <path d="M11.25 2.75v4M9.25 4.75h4" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

function GitHubMarkIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8 1.5a6.5 6.5 0 0 0-2.05 12.67c.32.06.44-.14.44-.31v-1.1c-1.8.39-2.18-.77-2.18-.77-.3-.75-.72-.95-.72-.95-.59-.4.04-.4.04-.4.65.05 1 .67 1 .67.58.99 1.52.7 1.89.54.06-.42.23-.7.41-.86-1.44-.16-2.95-.72-2.95-3.2 0-.71.25-1.29.67-1.74-.07-.16-.29-.82.06-1.71 0 0 .55-.18 1.79.66a6.2 6.2 0 0 1 3.26 0c1.24-.84 1.79-.66 1.79-.66.35.89.13 1.55.06 1.71.42.45.67 1.03.67 1.74 0 2.49-1.51 3.04-2.96 3.2.23.2.44.6.44 1.21v1.79c0 .17.12.37.44.31A6.5 6.5 0 0 0 8 1.5Z"
      />
    </svg>
  );
}

function LockIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="3.25" y="7" width="9.5" height="6.75" rx="1.75" stroke="currentColor" strokeWidth="1.3" />
      <path d="M5.5 7V5.25a2.5 2.5 0 0 1 5 0V7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function StackServerIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="2.5" width="11" height="3.25" rx="1" stroke="currentColor" strokeWidth="1.25" />
      <rect x="2.5" y="6.35" width="11" height="3.25" rx="1" stroke="currentColor" strokeWidth="1.25" />
      <rect x="2.5" y="10.25" width="11" height="3.25" rx="1" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  );
}

function ApiCodeIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M5.25 4.75 2 8l3.25 3.25M10.75 4.75 14 8l-3.25 3.25M9 3.5 7 12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AppsFourIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="5" cy="5" r="2" fill="currentColor" />
      <circle cx="11" cy="5" r="2" fill="currentColor" />
      <circle cx="5" cy="11" r="2" fill="currentColor" />
      <circle cx="11" cy="11" r="2" fill="currentColor" />
    </svg>
  );
}

function BillingCardIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="3.5" width="12" height="9" rx="1.75" stroke="currentColor" strokeWidth="1.3" />
      <path d="M2 6.5h12M4.5 9.75h2.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function UsageBarsIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M3 13V7.5M6.5 13V4.5M10 13V6.5M13 13V3M2 13h12" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" />
    </svg>
  );
}

function ImportExportIcon({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M3 5.5h10m0 0L10.5 3M13 5.5 10.5 8M13 10.5H3m0 0L5.5 8M3 10.5 5.5 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export interface SettingsNavItem {
  id: SettingsPageId;
  label: string;
  keywords: string;
  icon: React.ReactNode;
}

export interface SettingsNavGroup {
  id: string;
  label: string;
  items: SettingsNavItem[];
}

export const SETTINGS_OVERVIEW_ITEM: SettingsNavItem = {
  id: "overview",
  label: "Overview",
  keywords: "overview home summary workspace dashboard",
  icon: <BuildingIcon className="size-3.5 shrink-0" />,
};

export const SETTINGS_NAV_GROUPS: SettingsNavGroup[] = [
  {
    id: "issues",
    label: "Issues",
    items: [
      {
        id: "issue_labels",
        label: "Labels",
        keywords: "issue labels tags colors categories",
        icon: <TagIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "issue_templates",
        label: "Templates",
        keywords: "issue templates bug feature draft",
        icon: <TemplateDocIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "issue_slas",
        label: "SLAs",
        keywords: "sla response time service level breach priority",
        icon: <FlameSlaIcon className="size-3.5 shrink-0" />,
      },
    ],
  },
  {
    id: "projects",
    label: "Projects",
    items: [
      {
        id: "project_labels",
        label: "Labels",
        keywords: "project labels tags roadmap",
        icon: <TagIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "project_templates",
        label: "Templates",
        keywords: "project templates blueprint launch",
        icon: <TemplateDocIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "project_statuses",
        label: "Statuses",
        keywords: "project statuses planned backlog in progress completed",
        icon: <HalfHexIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "project_updates",
        label: "Updates",
        keywords: "project updates weekly status reminder",
        icon: <UpdateChartIcon className="size-3.5 shrink-0" />,
      },
    ],
  },
  {
    id: "features",
    label: "Features",
    items: [
      {
        id: "feature_ai",
        label: "AI & agents",
        keywords: "ai agents nexus gemini assistant",
        icon: <AiSparkIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_code",
        label: "Nexus Code",
        keywords: "code pr branch commit git linear code",
        icon: <AgentPlaneIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_automations",
        label: "Automations",
        keywords: "automations triggers rules workflows",
        icon: <AutomationsIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_reviews",
        label: "Reviews",
        keywords: "reviews approval pr code review",
        icon: <PullRequestIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_initiatives",
        label: "Initiatives",
        keywords: "initiatives roadmap strategy goals",
        icon: <InitiativeArchIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_documents",
        label: "Documents",
        keywords: "documents docs specs wiki notes",
        icon: <PageDocIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_customer_requests",
        label: "Customer requests",
        keywords: "customer requests feedback intake support",
        icon: <CustomerReqIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_releases",
        label: "Releases",
        keywords: "releases deployment versions changelog",
        icon: <ReleaseBoxIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_pulse",
        label: "Pulse",
        keywords: "pulse digest summary feed activity",
        icon: <PulseBoltIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_asks",
        label: "Asks",
        keywords: "asks intake slack form requests",
        icon: <AsksNodesIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "feature_emojis",
        label: "Emojis",
        keywords: "emojis reactions custom icons",
        icon: <EmojiSmileIcon className="size-3.5 shrink-0" />,
      },
    ],
  },
  {
    id: "integrations",
    label: "Integrations",
    items: [
      {
        id: "integrations_all",
        label: "All integrations",
        keywords: "integrations slack figma sentry webhooks",
        icon: <IntegrationsGridIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "integrations_github",
        label: "GitHub",
        keywords: "github git pull request sync repository",
        icon: <GitHubMarkIcon className="size-3.5 shrink-0" />,
      },
    ],
  },
  {
    id: "administration",
    label: "Administration",
    items: [
      {
        id: "admin_general",
        label: "General",
        keywords: "general workspace name theme dark light url slug",
        icon: <BuildingIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_teams",
        label: "Teams",
        keywords: "teams groups departments",
        icon: <TeamSquareIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_members",
        label: "Members",
        keywords: "members users invite rbac roles",
        icon: <UsersGroupIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_permissions",
        label: "Permissions",
        keywords: "permissions rbac access owner admin viewer",
        icon: <LockIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_security",
        label: "Security",
        keywords: "security sessions devices tokens revoke",
        icon: <ShieldCheckIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_mcp",
        label: "MCP connectors",
        keywords: "mcp model context protocol tools servers",
        icon: <StackServerIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_api",
        label: "API",
        keywords: "api keys bearer webhooks rest endpoint",
        icon: <ApiCodeIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_applications",
        label: "Applications",
        keywords: "applications oauth apps bots",
        icon: <AppsFourIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_billing",
        label: "Billing",
        keywords: "billing plan invoice subscription",
        icon: <BillingCardIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_usage",
        label: "Usage & limits",
        keywords: "usage limits quotas metrics storage",
        icon: <UsageBarsIcon className="size-3.5 shrink-0" />,
      },
      {
        id: "admin_import_export",
        label: "Import & export",
        keywords: "import export json csv backup migrate",
        icon: <ImportExportIcon className="size-3.5 shrink-0" />,
      },
    ],
  },
];
