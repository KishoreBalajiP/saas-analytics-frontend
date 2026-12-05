import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Lightbulb, ThumbsUp, X } from "lucide-react";

import { EmptyState, ErrorState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import * as insightsApi from "@/features/insights/api";
import { describeInsight } from "@/features/insights/describe";
import { useTenantSession } from "@/lib/auth/session";
import { Permissions, hasPermission } from "@/lib/permissions";

export function InsightFeed({
  dashboardId,
  metric,
  standalone = false,
}: {
  dashboardId?: string;
  metric?: string;
  /**
   * The /insights page renders loading, empty, error and permission states.
   * Embedded in a dashboard (default) the feed stays silent unless it has items.
   */
  standalone?: boolean;
}) {
  const { permissions } = useTenantSession();
  const canView = hasPermission(permissions, Permissions.ANALYTICS_VIEW);
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ["insights", dashboardId ?? null, metric ?? null],
    queryFn: () =>
      insightsApi.list({ ...(dashboardId ? { dashboardId } : {}), ...(metric ? { metric } : {}) }),
    enabled: canView,
  });
  const dismiss = useMutation({
    mutationFn: (id: string) => insightsApi.dismiss(id),
    onSuccess: () => void client.invalidateQueries({ queryKey: ["insights"] }),
  });
  const rate = useMutation({
    mutationFn: ({ id, rating }: { id: string; rating: "up" | "down" }) =>
      insightsApi.feedback(id, rating),
  });

  if (!canView)
    return standalone ? <ErrorState error={{ statusCode: 403 }} resource="Insights" /> : null;
  if (query.isLoading)
    return standalone ? (
      <div className="space-y-3" aria-busy="true">
        <Skeleton className="h-20 w-full rounded-xl" />
        <Skeleton className="h-20 w-full rounded-xl" />
      </div>
    ) : null;
  if (query.isError)
    return standalone ? (
      <ErrorState error={query.error} onRetry={() => query.refetch()} resource="Insights" />
    ) : null;
  const items = query.data?.data ?? [];
  if (!items.length)
    return standalone ? (
      <EmptyState
        icon={<Lightbulb className="h-5 w-5" />}
        title="No insights yet"
        description="Insights appear here when your metrics show a notable change. Check back after your data syncs."
      />
    ) : null;

  return (
    <section
      aria-label="Insights"
      className="overflow-hidden rounded-xl border border-border bg-card shadow-card"
    >
      <h2 className="flex items-center gap-2 border-b border-border px-5 py-3 text-sm font-semibold">
        <Lightbulb className="h-4 w-4 text-primary" aria-hidden="true" />
        Insights
      </h2>
      <ul className="divide-y divide-border">
        {items.map((i) => (
          <li
            key={i._id}
            className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 text-sm"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-medium text-foreground">{describeInsight(i)}</p>
              {i.narration?.claims.map((c) => (
                <p key={c.text} className="text-muted-foreground">
                  {c.text}
                </p>
              ))}
            </div>
            <div className="flex shrink-0 gap-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => rate.mutate({ id: i._id, rating: "up" })}
              >
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                Useful
              </Button>
              <Button size="sm" variant="ghost" onClick={() => dismiss.mutate(i._id)}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Dismiss
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
