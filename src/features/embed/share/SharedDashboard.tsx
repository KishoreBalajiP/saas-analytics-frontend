import { useQuery } from "@tanstack/react-query";
import { Link2Off } from "lucide-react";

import { WidgetView } from "@/components/common/WidgetView";
import { Skeleton } from "@/components/ui/skeleton";
import * as embedApi from "@/features/embed/api";
import type { AnalyticsResult, WidgetType } from "@/lib/api/types";

function ShareHeader() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-6">
        <span className="flex items-center gap-2">
          <img src="/analivo-mark.svg" alt="" className="h-6 w-6" />
          <span className="font-display text-sm font-semibold tracking-tight">Analivo</span>
        </span>
        <span className="rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
          Shared dashboard · read-only
        </span>
      </div>
    </header>
  );
}

/** Public share link page. The secret lives in the URL fragment (never sent to servers). */
export function SharedDashboard({ secret }: { secret: string }) {
  const query = useQuery({
    queryKey: ["embed", "share", secret],
    queryFn: () => embedApi.viewShare(secret),
    enabled: Boolean(secret),
    retry: false,
  });
  if (!secret || query.isError)
    return (
      <div className="min-h-screen bg-background">
        <ShareHeader />
        <div className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Link2Off className="h-5 w-5" aria-hidden="true" />
          </span>
          <p role="alert" className="text-sm text-destructive">
            This share link is invalid, revoked or expired.
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            Ask the person who shared it for a new link.
          </p>
        </div>
      </div>
    );
  if (query.isLoading || !query.data)
    return (
      <div className="min-h-screen bg-background">
        <ShareHeader />
        <div className="mx-auto max-w-6xl space-y-4 px-6 py-8">
          <p role="status" className="sr-only">
            Loading…
          </p>
          <Skeleton className="h-7 w-64" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
          </div>
        </div>
      </div>
    );
  const { dashboard, widgets } = query.data;
  return (
    <div className="min-h-screen bg-background">
      <ShareHeader />
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <div className="border-b border-border pb-5">
          <h1 className="text-2xl font-semibold tracking-tight">{dashboard.name}</h1>
          {dashboard.description ? (
            <p className="mt-1.5 text-sm text-muted-foreground">{dashboard.description}</p>
          ) : null}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {widgets.map((w) => (
            <section
              key={w.key}
              className="overflow-hidden rounded-xl border border-border bg-card shadow-card"
            >
              <h2 className="border-b border-border px-5 py-3 text-sm font-semibold">{w.name}</h2>
              <div className="p-5">
                {w.result ? (
                  <WidgetView
                    type={w.type as WidgetType}
                    result={w.result as unknown as AnalyticsResult}
                  />
                ) : (
                  <p className="text-sm text-muted-foreground">
                    This widget could not be rendered.
                  </p>
                )}
              </div>
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
