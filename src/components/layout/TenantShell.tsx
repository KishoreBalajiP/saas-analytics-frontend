import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Bell,
  ChevronDown,
  Code2,
  CreditCard,
  Database,
  FileText,
  Key,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  MessageSquare,
  MonitorSmartphone,
  Settings,
  Sigma,
  ShieldAlert,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Brand } from "@/components/common/Brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import * as notificationsApi from "@/features/notifications/api";
import { useTenantSession } from "@/lib/auth/session";
import { forgetWorkspace } from "@/lib/auth/workspaceSlug";
// support: read-only support session banner (roadmap 2.3).
import { SupportSessionBanner } from "@/features/support/components/SupportSessionBanner";
import { consumeSupportExit } from "@/lib/auth/supportSession";
import { cn } from "@/lib/utils";

import {
  Avatar,
  MobileScrim,
  ShellLoading,
  isActivePath,
  SidebarNav,
  type ShellNavGroup,
} from "./ShellPrimitives";

const NAV_GROUPS: ShellNavGroup[] = [
  {
    label: "Workspace",
    items: [
      {
        to: "/dashboard",
        label: "Overview",
        icon: LayoutDashboard,
        description: "Home dashboard with setup status",
      },
      {
        to: "/notifications",
        label: "Notifications",
        icon: Bell,
        description: "View notifications",
      },
    ],
  },
  {
    label: "Data",
    items: [
      {
        to: "/datasets",
        label: "Datasets",
        icon: Database,
        description: "Connect and manage data sources",
      },
      {
        to: "/analytics",
        label: "Analytics",
        icon: BarChart3,
        description: "Query and explore your data",
      },
      // ai-catalogue: metric catalogue.
      { to: "/metrics", label: "Metrics", icon: Sigma, description: "Define business metrics" },
      // ai-ask: natural-language questions (the page shows a fallback when AI is off).
      {
        to: "/ask",
        label: "Ask",
        icon: MessageSquare,
        description: "Ask a question about your data",
      },
    ],
  },
  {
    label: "Insights",
    items: [
      {
        to: "/dashboards",
        label: "Dashboards",
        icon: Activity,
        description: "Visualize metrics in real time",
      },
      {
        to: "/reports",
        label: "Reports",
        icon: FileText,
        description: "Schedule and export reports",
      },
      {
        to: "/insights",
        label: "Insights",
        icon: Lightbulb,
        description: "Automatically detected changes in your metrics",
      },
      {
        to: "/alerts",
        label: "Alerts",
        icon: ShieldAlert,
        description: "Monitor conditions and get notified",
      },
    ],
  },
  {
    label: "Developers",
    items: [
      { to: "/api-keys", label: "API keys", icon: Key, description: "Manage API access keys" },
      {
        to: "/developers",
        label: "API reference",
        icon: Code2,
        description: "Developer documentation for the external API",
      },
      {
        to: "/embed",
        label: "Embed",
        icon: MonitorSmartphone,
        description: "Embed analytics externally",
      },
    ],
  },
  {
    label: "Administration",
    items: [
      {
        to: "/settings/members",
        label: "Members",
        icon: Users,
        description: "Invite people and manage workspace members",
      },
      {
        to: "/billing",
        label: "Subscription",
        icon: CreditCard,
        description: "Manage subscription and billing",
      },
      {
        to: "/settings",
        label: "Settings",
        icon: Settings,
        description: "Configure workspace preferences",
      },
    ],
  },
];

const dismissedMfaRecommendations = new Set<string>();

export function TenantShell({ children }: { children: ReactNode }) {
  const { status, me, tenantSlug, signOut } = useTenantSession();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mfaRecommendationDismissed, setMfaRecommendationDismissed] = useState(true);
  const userId = me?.id ?? me?._id ?? null;
  const mfaRecommendationKey = userId ? `analivo:mfa-recommendation-dismissed:${userId}` : null;

  // mfa-tenant: an enrolment-only session may only set up MFA.
  const mustEnrolMfa = status === "authenticated" && Boolean(me?.mfa?.enrollmentRequired);
  useEffect(() => {
    // support: an ended support session returns the operator to the console.
    if (status === "anonymous")
      void navigate({ to: consumeSupportExit() ? "/admin/support" : "/login" });
    else if (mustEnrolMfa) void navigate({ to: "/mfa-setup" });
  }, [status, mustEnrolMfa, navigate]);

  useEffect(() => {
    if (!mfaRecommendationKey) return;
    try {
      setMfaRecommendationDismissed(
        dismissedMfaRecommendations.has(mfaRecommendationKey) ||
          window.localStorage.getItem(mfaRecommendationKey) === "true",
      );
    } catch {
      setMfaRecommendationDismissed(dismissedMfaRecommendations.has(mfaRecommendationKey));
    }
  }, [mfaRecommendationKey]);

  const showMfaRecommendation =
    status === "authenticated" &&
    !mustEnrolMfa &&
    !me?.mfa?.enabled &&
    !me?.mfa?.required &&
    !mfaRecommendationDismissed;

  const dismissMfaRecommendation = () => {
    if (mfaRecommendationKey) {
      dismissedMfaRecommendations.add(mfaRecommendationKey);
      try {
        window.localStorage.setItem(mfaRecommendationKey, "true");
      } catch {
        // Keep the dismissal for this browser session if storage is unavailable.
      }
    }
    setMfaRecommendationDismissed(true);
  };

  const unread = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: notificationsApi.unreadCount,
    enabled: status === "authenticated" && !mustEnrolMfa,
    refetchInterval: 60_000,
    retry: false,
  });

  if (status !== "authenticated" || mustEnrolMfa) {
    return <ShellLoading />;
  }

  const unreadCount = unread.data?.count ?? 0;
  const workspace = me?.tenant?.name ?? tenantSlug ?? "Workspace";
  const section =
    NAV_GROUPS.flatMap((group) => group.items)
      .filter((item) => isActivePath(pathname, item.to))
      .sort((a, b) => b.to.length - a.to.length)[0]?.label ?? "Workspace";
  const groups: ShellNavGroup[] = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.map((item) =>
      item.to === "/notifications" && unreadCount > 0
        ? {
            ...item,
            badge: (
              <Badge className="ml-auto h-5 shrink-0 px-1.5 text-[10px]" variant="secondary">
                {unreadCount}
              </Badge>
            ),
          }
        : item,
    ),
  }));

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
          <Brand compact tone="inverse" />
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
        <div className="shrink-0 px-3 pt-4">
          <div className="flex items-center gap-3 rounded-lg border border-sidebar-border bg-sidebar-accent/40 px-3 py-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sidebar-primary text-xs font-bold uppercase text-sidebar-primary-foreground"
            >
              {workspace.slice(0, 2)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-sidebar-foreground/60">Workspace</p>
              <p className="truncate text-sm font-medium text-sidebar-accent-foreground">
                {workspace}
              </p>
            </div>
          </div>
        </div>
        <SidebarNav
          groups={groups}
          pathname={pathname}
          label="Main navigation"
          onNavigate={() => setMobileOpen(false)}
        />
        <div className="flex shrink-0 gap-3 border-t border-sidebar-border px-5 py-3 text-[11px] text-sidebar-foreground/50">
          <AppLink to="/terms" className="hover:text-sidebar-accent-foreground">
            Terms
          </AppLink>
          <AppLink to="/privacy" className="hover:text-sidebar-accent-foreground">
            Privacy
          </AppLink>
          <AppLink to="/cookies" className="hover:text-sidebar-accent-foreground">
            Cookies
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
            <span className="hidden max-w-[16rem] truncate text-muted-foreground sm:inline">
              {workspace}
            </span>
            <span className="hidden text-muted-foreground/50 sm:inline" aria-hidden="true">
              /
            </span>
            <span className="truncate font-medium text-foreground">{section}</span>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Button variant="ghost" size="icon" asChild aria-label="Notifications">
              <AppLink to="/notifications" className="relative">
                <Bell className="h-4 w-4" />
                {unreadCount > 0 ? (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-destructive ring-2 ring-card" />
                ) : null}
              </AppLink>
            </Button>
            <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />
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
                    <p className="truncate text-xs text-muted-foreground">{workspace}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <AppLink to="/profile">
                    <User className="mr-2 h-4 w-4" /> Profile & security
                  </AppLink>
                </DropdownMenuItem>
                {/* onboarding: sign out and pick another workspace on the sign-in page. */}
                <DropdownMenuItem
                  onClick={async () => {
                    await signOut();
                    forgetWorkspace();
                    void navigate({ to: "/login" });
                  }}
                >
                  <ArrowLeftRight className="mr-2 h-4 w-4" /> Switch workspace
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    await signOut();
                    void navigate({ to: "/login" });
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <div className="shrink-0">
          <SupportSessionBanner />
        </div>
        {showMfaRecommendation ? (
          <section
            role="region"
            aria-label="Security recommendation"
            className="flex flex-wrap items-center gap-3 border-b border-primary/20 bg-primary/5 px-4 py-3 lg:px-8"
          >
            <ShieldCheck className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Add an extra layer of account protection</p>
              <p className="text-sm text-muted-foreground">
                Use an authenticator app to help keep your Analivo account secure.
              </p>
            </div>
            <Button size="sm" asChild>
              <AppLink to="/profile">Set up MFA</AppLink>
            </Button>
            <Button
              size="icon"
              variant="ghost"
              aria-label="Dismiss security recommendation"
              onClick={dismissMfaRecommendation}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </section>
        ) : null}
        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
