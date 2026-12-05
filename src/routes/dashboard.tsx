import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  BarChart3,
  Check,
  ChevronRight,
  Database,
  FileText,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

import { TenantPortal } from "@/components/layout/TenantPortal";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useTenantSession } from "@/lib/auth/session";
import { AppLink } from "@/components/common/AppLink";
import * as connectorsApi from "@/features/datasets/api";
import * as dashboardsApi from "@/features/dashboards/api";
import { ErrorState } from "@/components/common/states";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — Analytics Console" },
      { name: "description", content: "Tenant analytics overview." },
    ],
  }),
  component: DashboardPage,
});

export function DashboardPage() {
  return (
    <TenantPortal>
      <DashboardContent />
    </TenantPortal>
  );
}

const QUICK_LINKS = [
  { to: "/datasets", label: "Datasets", icon: Database, desc: "Connect and manage data sources" },
  { to: "/analytics", label: "Analytics", icon: BarChart3, desc: "Query and explore your data" },
  {
    to: "/dashboards",
    label: "Dashboards",
    icon: Activity,
    desc: "Open and manage saved visualizations",
  },
  { to: "/reports", label: "Reports", icon: FileText, desc: "Schedule and export reports" },
  {
    to: "/alerts",
    label: "Alerts",
    icon: ShieldAlert,
    desc: "Monitor conditions and get notified",
  },
];

function DashboardContent() {
  const { me, tenantSlug } = useTenantSession();
  const connectorsQuery = useQuery({
    queryKey: ["connectors", "onboarding-status"],
    queryFn: () => connectorsApi.list({ page: 1, limit: 100 }),
  });
  const dashboardsQuery = useQuery({
    queryKey: ["dashboards", "onboarding-status"],
    queryFn: () => dashboardsApi.list({ page: 1, limit: 100 }),
  });
  const connectors = connectorsQuery.data?.data ?? [];
  const hasSyncedSource = connectors.some((connector) => Boolean(connector.lastSyncedAt));
  const dashboardCount =
    dashboardsQuery.data?.meta?.total ?? dashboardsQuery.data?.data.length ?? 0;
  const hasDashboard = dashboardCount > 0;
  const setupComplete = hasSyncedSource && hasDashboard;
  const setupUnavailable = connectorsQuery.isError || dashboardsQuery.isError;
  const isLoading = connectorsQuery.isLoading || dashboardsQuery.isLoading;

  // Summary figures come from the same two queries; no extra requests.
  const stats = [
    {
      label: "Data sources",
      value: connectorsQuery.data?.meta?.total ?? connectors.length,
      icon: Database,
      to: "/datasets",
    },
    {
      label: "Synced sources",
      value: connectors.filter((connector) => Boolean(connector.lastSyncedAt)).length,
      icon: RefreshCw,
      to: "/datasets",
    },
    {
      label: "Dashboards",
      value: dashboardCount,
      icon: Activity,
      to: "/dashboards",
    },
  ];

  const steps = [
    { label: "Connect and sync a data source", done: hasSyncedSource },
    { label: "Create your first dashboard", done: hasDashboard },
  ];

  return (
    <>
      <PageHeader
        title={`Welcome, ${me?.profile?.name ?? me?.email ?? "user"}`}
        description={`Tenant: ${tenantSlug ?? me?.tenantId ?? "—"}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <AppLink to="/datasets">
                <Database className="h-4 w-4" /> Add data
              </AppLink>
            </Button>
            <Button asChild size="sm">
              <AppLink to="/dashboards">
                <Activity className="h-4 w-4" /> Open dashboards
              </AppLink>
            </Button>
          </>
        }
      />

      {setupUnavailable ? (
        <div className="mb-6">
          <ErrorState
            error={connectorsQuery.error ?? dashboardsQuery.error}
            resource="Dashboard"
            onRetry={() => {
              void connectorsQuery.refetch();
              void dashboardsQuery.refetch();
            }}
          />
        </div>
      ) : null}

      <section aria-label="Workspace summary" className="mb-6 grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <AppLink
            key={stat.label}
            to={stat.to}
            className="group rounded-xl border border-border bg-card p-5 shadow-card transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
              <stat.icon
                className="h-4 w-4 text-muted-foreground group-hover:text-primary"
                aria-hidden="true"
              />
            </div>
            {isLoading ? (
              <Skeleton className="mt-3 h-8 w-16" />
            ) : (
              <p className="mt-2 text-3xl font-semibold tabular-nums tracking-tight">
                {setupUnavailable ? "—" : stat.value.toLocaleString()}
              </p>
            )}
          </AppLink>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        {isLoading ? (
          <Skeleton className="h-56 w-full rounded-xl" />
        ) : (
          <Card className={setupComplete ? "border-success/30" : undefined}>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Sparkles
                  className={cn("h-4 w-4", setupComplete ? "text-success" : "text-primary")}
                />
                {setupUnavailable
                  ? "Workspace setup status unavailable"
                  : setupComplete
                    ? "Workspace setup complete"
                    : "Finish your workspace setup"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>
                {setupUnavailable
                  ? "We could not confirm setup progress from the server."
                  : setupComplete
                    ? `A data source has synced and your workspace has ${dashboardCount} dashboard${dashboardCount === 1 ? "" : "s"}.`
                    : hasDashboard
                      ? `You have ${dashboardCount} dashboard${dashboardCount === 1 ? "" : "s"}. Upload a file or sync a data source to fill ${dashboardCount === 1 ? "it" : "them"} with real data.`
                      : hasSyncedSource
                        ? "Your data is ready. Create your first dashboard to save charts from it."
                        : "Upload a file or connect a data source, then create your first dashboard. You can leave and resume later."}
              </p>
              {!setupUnavailable ? (
                <ol className="space-y-2.5">
                  {steps.map((step, index) => (
                    <li key={step.label} className="flex items-center gap-3 text-foreground">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                          step.done
                            ? "bg-success/15 text-success"
                            : "border border-border bg-background text-muted-foreground",
                        )}
                      >
                        {step.done ? <Check className="h-3.5 w-3.5" /> : index + 1}
                      </span>
                      <span className={cn(step.done && "text-muted-foreground")}>{step.label}</span>
                      <span className="sr-only">{step.done ? "(done)" : "(to do)"}</span>
                    </li>
                  ))}
                </ol>
              ) : null}
              <Button asChild variant={setupComplete ? "outline" : "default"} size="sm">
                <AppLink to="/onboarding">
                  {setupUnavailable
                    ? "Check setup"
                    : setupComplete
                      ? "Review setup"
                      : "Continue setup"}
                </AppLink>
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Quick access</CardTitle>
          </CardHeader>
          <CardContent className="p-2 pt-0">
            <ul className="divide-y divide-border">
              {QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <AppLink
                    to={link.to}
                    className="group flex items-center gap-3 rounded-md px-4 py-3 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <link.icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-foreground">
                        {link.label}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {link.desc}
                      </span>
                    </span>
                    <ChevronRight
                      className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </AppLink>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
