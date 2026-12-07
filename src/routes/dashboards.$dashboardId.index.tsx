import { createFileRoute } from "@tanstack/react-router";

import { DashboardDetailView } from "@/features/dashboards/components/DashboardDetailView";
import { Breadcrumbs } from "@/components/layout/PageHeader";
import { TenantPortal } from "@/components/layout/TenantPortal";
// ai-insights: insight feed per dashboard.
import { InsightFeed } from "@/features/insights/components/InsightFeed";

export const Route = createFileRoute("/dashboards/$dashboardId/")({
  head: () => ({ meta: [{ title: "Dashboard — Analytics Console" }] }),
  component: DashboardDetailPage,
});

function DashboardDetailPage() {
  const { dashboardId } = Route.useParams();
  return (
    <TenantPortal>
      <Breadcrumbs crumbs={[{ label: "Dashboards", to: "/dashboards" }, { label: "View" }]} />
      <DashboardDetailView dashboardId={dashboardId} />
      <div className="mt-8">
        <InsightFeed dashboardId={dashboardId} />
      </div>
    </TenantPortal>
  );
}
