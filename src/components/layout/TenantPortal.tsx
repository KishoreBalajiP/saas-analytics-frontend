import { useQueryClient } from "@tanstack/react-query";
import { useRouter, useRouterState } from "@tanstack/react-router";
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";

import { TenantShell } from "@/components/layout/TenantShell";
import { dashboardListQuery } from "@/features/dashboards/queries";
import { datasetListQuery } from "@/features/datasets/queries";
import { TenantSessionProvider, useTenantSession } from "@/lib/auth/session";
import { Permissions, hasPermission } from "@/lib/permissions";

const InsideShell = createContext(false);

/** First path segment of every page that renders inside the workspace shell. */
const TENANT_SECTIONS = new Set([
  "alerts",
  "analytics",
  "api-keys",
  "ask",
  "billing",
  "dashboard",
  "dashboards",
  "datasets",
  "developers",
  "embed",
  "insights",
  "metrics",
  "notifications",
  "onboarding",
  "pricing",
  "profile",
  "reports",
  "settings",
]);

export function isTenantPath(path: string) {
  return TENANT_SECTIONS.has(path.split("/")[1] ?? "");
}

/**
 * Wraps a workspace page with session context + shell layout. Under
 * `TenantPortalHost` the shell is already mounted, so only the page renders.
 * TenantShell handles the unauthenticated → /login redirect.
 */
export function TenantPortal({ children }: { children: ReactNode }) {
  if (useContext(InsideShell)) return <>{children}</>;
  return (
    <TenantSessionProvider>
      <TenantShell>{children}</TenantShell>
    </TenantSessionProvider>
  );
}

/**
 * Keeps one session and one shell mounted while the user moves between
 * workspace pages, so navigation swaps only the page content instead of
 * rebuilding the sidebar and reloading the profile on every click.
 */
export function TenantPortalHost({ children }: { children: ReactNode }) {
  const tenantPage = useRouterState({
    select: (state) => isTenantPath(state.matches[state.matches.length - 1]?.pathname ?? ""),
  });
  if (!tenantPage) return <>{children}</>;
  return (
    <TenantSessionProvider>
      <InsideShell.Provider value={true}>
        <WorkspaceWarmup />
        <TenantShell>{children}</TenantShell>
      </InsideShell.Provider>
    </TenantSessionProvider>
  );
}

const PRELOAD_PATHS = [
  "/dashboard",
  "/datasets",
  "/dashboards",
  "/analytics",
  "/reports",
  "/alerts",
  "/ask",
  "/metrics",
  "/insights",
  "/billing",
  "/settings",
];
const PROFILE_MAX_AGE_MS = 60_000;

/**
 * Once signed in: load the code of the main pages and the two most used
 * lists while the browser is idle, and re-check the profile (permissions)
 * on navigation when it is more than a minute old.
 */
function WorkspaceWarmup() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { status, me, permissions, refetch } = useTenantSession();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const checkedAt = useRef(Date.now());
  const ready = status === "authenticated" && !me?.mfa?.enrollmentRequired;
  const canDatasets = hasPermission(permissions, Permissions.CONNECTORS_VIEW);
  const canDashboards = hasPermission(permissions, Permissions.DASHBOARDS_VIEW);

  useEffect(() => {
    if (!ready || Date.now() - checkedAt.current < PROFILE_MAX_AGE_MS) return;
    checkedAt.current = Date.now();
    void refetch();
  }, [pathname, ready, refetch]);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => {
      for (const to of PRELOAD_PATHS) {
        // Best effort: a failed preload is retried by the real navigation.
        void router.preloadRoute({ to } as never).catch(() => undefined);
      }
      if (canDatasets) void queryClient.prefetchQuery(datasetListQuery());
      if (canDashboards) void queryClient.prefetchQuery(dashboardListQuery());
    }, 800);
    return () => window.clearTimeout(timer);
  }, [ready, router, queryClient, canDatasets, canDashboards]);

  return null;
}
