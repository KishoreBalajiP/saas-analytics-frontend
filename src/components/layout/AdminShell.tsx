import { useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  ArrowLeft,
  BadgeDollarSign,
  Building2,
  ChevronDown,
  Database,
  FileCheck,
  Flag,
  Headphones,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Monitor,
  ScrollText,
  Trash2,
  Settings2,
  Shield,
  ShieldAlert,
  UserCog,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Brand } from "@/components/common/Brand";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { adminScopeOf, adminTypeLabel, describeScope } from "@/features/admin/roles";
import { useAdminSession } from "@/lib/auth/session";
import { Permissions, hasAnyPermission, hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

import {
  Avatar,
  MobileScrim,
  ShellLoading,
  SidebarNav,
  type ShellNavGroup,
} from "./ShellPrimitives";

const ADMIN_NAV = [
  {
    to: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    // GET /admin/dashboard/summary requires iam.tenants.view.
    permission: Permissions.IAM_TENANTS_VIEW,
    description: "Admin overview and system monitoring",
  },
  {
    to: "/admin/tenants",
    label: "Tenants",
    icon: Building2,
    permission: Permissions.IAM_TENANTS_VIEW,
    description: "Manage workspace tenants and members",
  },
  // fe-gap: platform-wide tenant deletion queue.
  {
    to: "/admin/tenant-deletions",
    label: "Tenant deletions",
    icon: Trash2,
    permission: Permissions.IAM_TENANTS_VIEW,
    description: "Scheduled and completed workspace deletions",
  },
  {
    to: "/admin/access-requests",
    label: "Access requests",
    description: "Review workspace access requests",
    icon: Inbox,
    permission: Permissions.IAM_ACCESS_REQUESTS_VIEW,
  },
  {
    to: "/admin/admins",
    label: "Admins",
    icon: Shield,
    permission: Permissions.IAM_ADMINS_VIEW,
    description: "Manage administrator accounts",
  },
  {
    to: "/admin/roles",
    label: "Roles",
    icon: UserCog,
    permission: Permissions.IAM_ROLES_VIEW,
    description: "Manage roles and permissions",
  },
  {
    to: "/admin/plans",
    label: "Plans",
    icon: BadgeDollarSign,
    permission: Permissions.BILLING_PLANS_VIEW,
    description: "View and manage pricing plans",
  },
  {
    to: "/admin/subscriptions",
    label: "Subscriptions",
    icon: BadgeDollarSign,
    permission: Permissions.BILLING_SUBSCRIPTIONS_VIEW,
    description: "View and manage subscriptions",
  },
  {
    to: "/admin/entitlements",
    label: "Entitlements",
    icon: BadgeDollarSign,
    permission: Permissions.BILLING_ENTITLEMENTS_VIEW,
    description: "Inspect entitlements and overrides",
  },
  {
    to: "/admin/audit-logs",
    label: "Audit Logs",
    icon: ScrollText,
    permission: Permissions.AUDIT_LOGS_VIEW,
    description: "View audit trail and logs",
  },
  {
    to: "/admin/access-logs",
    label: "Access Logs",
    icon: Activity,
    permission: Permissions.ACCESS_LOGS_VIEW,
    description: "View access logs and activity history",
  },
  {
    to: "/admin/compliance",
    label: "Compliance",
    icon: FileCheck,
    permission: Permissions.COMPLIANCE_VIEW,
    description: "Data-subject requests (export, delete, restrict)",
  },
  {
    to: "/admin/support",
    label: "Support",
    icon: Headphones,
    permission: Permissions.SUPPORT_VIEW,
    description: "Tenant diagnostics and account support",
  },
  // detection: platform security alerts (roadmap 2.6)
  {
    to: "/admin/security-alerts",
    label: "Security alerts",
    icon: ShieldAlert,
    permission: Permissions.SECURITY_ALERTS_VIEW,
    description: "Triage platform security detections",
  },
  {
    to: "/admin/monitoring",
    label: "Monitoring",
    icon: Monitor,
    permission: Permissions.MONITORING_VIEW,
    description: "Monitor system health and metrics",
  },
  // config: platform configuration (roadmap 2.4).
  {
    to: "/admin/settings",
    label: "Settings",
    icon: Settings2,
    permission: Permissions.SETTINGS_VIEW,
    description: "Platform defaults inherited by workspaces",
  },
  {
    to: "/admin/feature-flags",
    label: "Feature flags",
    icon: Flag,
    permission: Permissions.FEATURE_FLAGS_VIEW,
    description: "Roll features out to workspaces",
  },
  // fe-gap: shared reference catalogues.
  {
    to: "/admin/master-data",
    label: "Master data",
    icon: Database,
    permission: Permissions.MASTER_DATA_VIEW,
    description: "Shared reference catalogues",
  },
  {
    to: "/admin/email-templates",
    label: "Email templates",
    icon: Mail,
    permission: Permissions.EMAIL_TEMPLATES_VIEW,
    description: "Edit transactional email templates",
  },
];

// roles: platform-wide surfaces the backend refuses to tenant-scoped admins
// (`adminScope.platform()`, 403 ADMIN_SCOPE_DENIED), so they are hidden for them.
const PLATFORM_ONLY_NAV: ReadonlySet<string> = new Set([
  "/admin/access-requests",
  "/admin/admins",
  "/admin/roles",
  "/admin/plans",
  "/admin/monitoring",
  "/admin/tenant-deletions",
  "/admin/master-data",
]);

// Visual grouping only; permission gating is applied to ADMIN_NAV above.
const ADMIN_NAV_SECTIONS: { label: string; routes: string[] }[] = [
  { label: "Overview", routes: ["/admin/dashboard", "/admin/monitoring"] },
  {
    label: "Tenants",
    routes: ["/admin/tenants", "/admin/access-requests", "/admin/tenant-deletions"],
  },
  { label: "Identity & access", routes: ["/admin/admins", "/admin/roles"] },
  { label: "Billing", routes: ["/admin/plans", "/admin/subscriptions", "/admin/entitlements"] },
  {
    label: "Security & compliance",
    routes: [
      "/admin/security-alerts",
      "/admin/audit-logs",
      "/admin/access-logs",
      "/admin/compliance",
    ],
  },
  { label: "Support", routes: ["/admin/support"] },
  {
    label: "Platform",
    routes: [
      "/admin/settings",
      "/admin/feature-flags",
      "/admin/master-data",
      "/admin/email-templates",
    ],
  },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const { status, me, permissions, signOut } = useAdminSession();
  const scope = adminScopeOf(me);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);

  // adminauth: an enrolment-only session (privileged admin without MFA)
  // can use nothing but MFA setup; the server refuses everything else.
  const mustEnrolMfa = status === "authenticated" && Boolean(me?.mfaEnrollmentRequired);

  useEffect(() => {
    if (status === "anonymous") void navigate({ to: "/admin/login" });
    else if (mustEnrolMfa) void navigate({ to: "/admin/mfa-setup" });
  }, [status, mustEnrolMfa, navigate]);

  if (status !== "authenticated" || mustEnrolMfa) {
    return <ShellLoading />;
  }

  const visible = ADMIN_NAV.filter(
    (item) =>
      hasPermission(permissions, item.permission) &&
      (scope.type === "platform" || !PLATFORM_ONLY_NAV.has(item.to)),
  );
  const groups: ShellNavGroup[] = ADMIN_NAV_SECTIONS.map((section) => ({
    label: section.label,
    items: visible.filter((item) => section.routes.includes(item.to)),
  }));
  // Anything not assigned to a section still shows, so new pages are never hidden.
  const assigned = new Set(ADMIN_NAV_SECTIONS.flatMap((section) => section.routes));
  const unassigned = visible.filter((item) => !assigned.has(item.to));
  if (unassigned.length) groups.push({ label: "More", items: unassigned });

  const roleLabel = adminTypeLabel(me?.adminType);
  const scopeLabel = describeScope(scope);

  return (
    <div className="flex h-dvh min-h-0 overflow-hidden bg-background">
      <MobileScrim open={mobileOpen} onClose={() => setMobileOpen(false)} />
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-200 lg:static lg:h-full lg:shrink-0 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-sidebar-border px-5">
          <Brand compact tone="inverse" suffix="Admin" />
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        <SidebarNav
          groups={groups}
          pathname={pathname}
          label="Admin navigation"
          onNavigate={() => setMobileOpen(false)}
        />
        <div className="shrink-0 border-t border-sidebar-border p-3">
          <AppLink
            to="/dashboard"
            className="flex h-9 items-center gap-3 rounded-md px-3 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Tenant portal
          </AppLink>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="z-20 flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur lg:px-8">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label="Toggle navigation"
          >
            <Menu className="h-4 w-4" />
          </Button>
          <div className="flex min-w-0 items-center gap-2 text-sm">
            <span className="hidden text-muted-foreground sm:inline">Admin portal</span>
            <span className="hidden text-muted-foreground/50 sm:inline" aria-hidden="true">
              /
            </span>
            <span className="truncate font-medium text-foreground">{roleLabel}</span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
              data-testid="admin-scope"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "h-1.5 w-1.5 rounded-full",
                  scope.type === "platform" ? "bg-warning" : "bg-primary",
                )}
              />
              {scopeLabel}
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="h-10 gap-2 px-2">
                  <Avatar label={me?.email} />
                  <span className="hidden max-w-[12rem] truncate text-sm font-medium md:inline">
                    {me?.email}
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-muted-foreground md:block" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="flex items-center gap-3 py-2 font-normal">
                  <Avatar label={me?.email} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{me?.email}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {roleLabel} · {scopeLabel}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {/* adminauth: MFA, recovery codes and password */}
                <DropdownMenuItem onClick={() => void navigate({ to: "/admin/security" })}>
                  <KeyRound className="mr-2 h-4 w-4" /> Account security
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await signOut();
                    void navigate({ to: "/admin/login" });
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
