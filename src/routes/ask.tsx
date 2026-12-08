import { createFileRoute } from "@tanstack/react-router";

import { TenantPortal } from "@/components/layout/TenantPortal";
import { PageHeader } from "@/components/layout/PageHeader";
import { AskView } from "@/features/ai/components/AskView";

export const Route = createFileRoute("/ask")({
  head: () => ({ meta: [{ title: "Ask — Analytics Console" }] }),
  component: () => (
    <TenantPortal>
      <PageHeader
        title="Ask a question"
        description="Type a question and get a chart you can add to a dashboard. Asking never changes your data."
        crumbs={[{ label: "Dashboard", to: "/dashboard" }, { label: "Ask" }]}
      />
      <AskView />
    </TenantPortal>
  ),
});
