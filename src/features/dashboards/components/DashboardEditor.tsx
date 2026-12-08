import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, Save, Settings2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { AppLink } from "@/components/common/AppLink";
import { EmptyState, ErrorState, InlineFieldErrors } from "@/components/common/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import * as connectorsApi from "@/features/datasets/api";
import { AskWidgetPanel } from "@/features/ai/components/AskWidgetPanel";
import * as dashboardsApi from "@/features/dashboards/api";
import { orderWidgets } from "@/features/dashboards/layout";
import { isSyncInFlight, selectableDatasets } from "@/features/datasets/sync";
import { DateRangeFields } from "@/features/analytics/components/DateRangeFields";
import {
  dateRangeFromDraft,
  draftFromDateRange,
  validateDateRangeDraft,
  type DateRangeDraft,
} from "@/features/analytics/dateRange";
import type { AnalyticsResult, Dashboard, DashboardExecutionEntry, Widget } from "@/lib/api/types";
import { Permissions, hasPermission } from "@/lib/permissions";
import { useTenantSession } from "@/lib/auth/session";

import { EditorCanvas } from "./EditorCanvas";
import { SharingPanel } from "./SharingPanel";
import { WidgetBuilder } from "./WidgetBuilder";

type JsonObject = Record<string, unknown>;

function jsonText(value: unknown) {
  return value ? JSON.stringify(value, null, 2) : "";
}

function parseObject(value: string, label: string): { value?: JsonObject; error?: string } {
  if (!value.trim()) return {};
  try {
    const parsed: unknown = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { error: `${label} must be a JSON object.` };
    }
    return { value: parsed as JsonObject };
  } catch {
    return { error: `${label} must contain valid JSON.` };
  }
}

export function DashboardEditor({ dashboardId }: { dashboardId: string }) {
  const { permissions } = useTenantSession();
  const queryClient = useQueryClient();
  const canView = hasPermission(permissions, Permissions.DASHBOARDS_VIEW);
  const canUpdate = hasPermission(permissions, Permissions.DASHBOARDS_UPDATE);
  const canExecute = hasPermission(permissions, Permissions.ANALYTICS_VIEW);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [addMode, setAddMode] = useState<"visual" | "ask">("visual");
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Raised after each added widget so the form starts empty again.
  const [draftNumber, setDraftNumber] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);

  const widgetsKey = ["dashboards", dashboardId, "widgets", { page: 1, limit: 200 }] as const;
  const executionKey = ["dashboards", "execution", dashboardId] as const;
  const dashboardQuery = useQuery({
    queryKey: ["dashboards", "detail", dashboardId],
    queryFn: () => dashboardsApi.get(dashboardId),
    enabled: canView && !!dashboardId,
  });
  const widgetsQuery = useQuery({
    queryKey: widgetsKey,
    queryFn: () => dashboardsApi.listWidgets(dashboardId, { page: 1, limit: 200 }),
    enabled: canView && !!dashboardId,
  });
  const connectorsQuery = useQuery({
    queryKey: ["connectors", "list", { limit: 200 }],
    queryFn: () => connectorsApi.list({ limit: 200 }),
    enabled: canUpdate,
    // A dataset that is still importing appears here when it is ready.
    refetchInterval: (query) =>
      query.state.data?.data.some((dataset) => isSyncInFlight(dataset)) ? 3000 : false,
  });
  const refreshWidgets = () => {
    void queryClient.invalidateQueries({ queryKey: ["dashboards", dashboardId, "widgets"] });
    void queryClient.invalidateQueries({ queryKey: executionKey });
  };

  if (!canView || !canUpdate)
    return <ErrorState error={{ statusCode: 403 }} resource="Dashboard editor" />;
  if (dashboardQuery.isLoading || widgetsQuery.isLoading || connectorsQuery.isLoading)
    return (
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_25rem]" aria-busy="true">
        <Skeleton className="h-[32rem] rounded-xl" />
        <Skeleton className="h-[32rem] rounded-xl" />
      </div>
    );
  if (dashboardQuery.isError)
    return (
      <ErrorState
        error={dashboardQuery.error}
        onRetry={() => dashboardQuery.refetch()}
        resource="Dashboard"
      />
    );
  if (widgetsQuery.isError)
    return (
      <ErrorState
        error={widgetsQuery.error}
        onRetry={() => widgetsQuery.refetch()}
        resource="Widgets"
      />
    );
  if (connectorsQuery.isError)
    return (
      <ErrorState
        error={connectorsQuery.error}
        onRetry={() => connectorsQuery.refetch()}
        resource="Datasets"
      />
    );

  const dashboard = dashboardQuery.data as Dashboard | undefined;
  if (!dashboard) return null;
  const widgets = orderWidgets((widgetsQuery.data?.data ?? dashboard.widgets ?? []) as Widget[]);
  const selected = widgets.find((w) => w._id === selectedId) ?? null;
  // Builders offer ready datasets only; a widget's current dataset stays selectable.
  const connectors = selectableDatasets(
    connectorsQuery.data?.data ?? [],
    widgets.map((w) => w.datasetId),
  );
  const importing = (connectorsQuery.data?.data ?? []).some((c) => isSyncInFlight(c));

  const openPanel = (widgetId: string | null) => {
    setSelectedId(widgetId);
    // On narrow screens the panel sits below the canvas.
    if (window.matchMedia("(max-width: 1279px)").matches)
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /** Show a saved widget at once, with its preview data, then confirm with the server. */
  const showSaved = (saved: Widget, result?: AnalyticsResult) => {
    queryClient.setQueryData<typeof widgetsQuery.data>(widgetsKey, (page) =>
      page ? { ...page, data: [...page.data.filter((w) => w._id !== saved._id), saved] } : page,
    );
    if (result)
      queryClient.setQueryData<DashboardExecutionEntry[]>(executionKey, (entries) => [
        ...(entries ?? []).filter((entry) => entry.widgetId !== saved._id),
        { widgetId: saved._id, name: saved.name, type: saved.type, result },
      ]);
    setSelectedId(null);
    setDraftNumber((n) => n + 1);
    refreshWidgets();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-card">
        <h2 className="min-w-0 truncate font-semibold">{dashboard.name}</h2>
        <Badge
          variant={dashboard.status === "published" ? "success" : "secondary"}
          className="capitalize"
        >
          {dashboard.status}
        </Badge>
        <span className="text-sm text-muted-foreground">
          {widgets.length} widget{widgets.length === 1 ? "" : "s"}
        </span>
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setSettingsOpen(true)}>
            <Settings2 className="h-4 w-4" /> Settings and sharing
          </Button>
          <Button size="sm" asChild>
            <AppLink to={`/dashboards/${dashboardId}` as string}>
              <Eye className="h-4 w-4" /> View dashboard
            </AppLink>
          </Button>
        </div>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <EditorCanvas
          dashboardId={dashboardId}
          widgets={widgets}
          widgetsKey={widgetsKey}
          canExecute={canExecute}
          selectedId={selectedId}
          onSelect={(widget) => openPanel(widget._id)}
          onAdd={() => openPanel(null)}
          onDeleted={(id) => {
            if (id === selectedId) setSelectedId(null);
            refreshWidgets();
          }}
        />

        <aside
          ref={panelRef}
          aria-label={selected ? "Edit widget" : "Add a widget"}
          className="scroll-mt-4 rounded-xl border border-border bg-card shadow-card xl:sticky xl:top-0 xl:max-h-[calc(100dvh-7.5rem)] xl:overflow-y-auto"
        >
          <div className="sticky top-0 z-20 flex items-center justify-between gap-2 rounded-t-xl border-b border-border bg-card px-5 py-3">
            <h2 className="truncate font-semibold">{selected ? "Edit widget" : "Add a widget"}</h2>
            {selected ? (
              <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}>
                Cancel
              </Button>
            ) : (
              <div
                role="group"
                aria-label="How to add a widget"
                className="flex rounded-md bg-muted p-0.5"
              >
                {(
                  [
                    ["visual", "Build"],
                    ["ask", "Ask AI"],
                  ] as const
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={addMode === mode}
                    onClick={() => setAddMode(mode)}
                    className={cn(
                      "rounded px-3 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      addMode === mode
                        ? "bg-card text-foreground shadow-card"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="p-5">
            {!selected && addMode === "ask" ? (
              <AskWidgetPanel dashboardId={dashboardId} onAdded={refreshWidgets} />
            ) : connectors.length === 0 && !selected ? (
              <EmptyState
                title={importing ? "Your data is importing" : "No data yet"}
                description={
                  importing
                    ? "This panel opens by itself when the first dataset is ready."
                    : "Paste a database connection string or upload a file, then come back to build charts from it."
                }
                action={
                  <Button asChild variant={importing ? "outline" : "default"}>
                    <AppLink to="/datasets">{importing ? "View datasets" : "Add data"}</AppLink>
                  </Button>
                }
              />
            ) : (
              <WidgetBuilder
                key={selected?._id ?? `new-${draftNumber}`}
                dashboardId={dashboardId}
                widget={selected}
                connectors={connectors}
                onSaved={showSaved}
              />
            )}
          </div>
        </aside>
      </div>

      <Sheet open={settingsOpen} onOpenChange={setSettingsOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          <SheetHeader className="mb-5">
            <SheetTitle>Settings and sharing</SheetTitle>
            <SheetDescription>Name, default date range, and who can open it.</SheetDescription>
          </SheetHeader>
          <div className="space-y-6">
            <DashboardSettings
              dashboard={dashboard}
              onSaved={() => {
                void queryClient.invalidateQueries({
                  queryKey: ["dashboards", "detail", dashboardId],
                });
                // The default date range changes what every widget shows.
                void queryClient.invalidateQueries({ queryKey: executionKey });
              }}
            />
            {/* vizbuilder: share management for the creator / dashboards.assign holders. */}
            {!dashboard.access || dashboard.access === "manage" ? (
              <SharingPanel dashboardId={dashboardId} />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

/** Dashboard default filters without the date range (edited with the picker). */
function filtersWithoutDateRange(filters: Dashboard["filters"]) {
  if (!filters || typeof filters !== "object") return undefined;
  const { dateRange: _dateRange, ...rest } = filters as JsonObject;
  return Object.keys(rest).length ? rest : undefined;
}

export function DashboardSettings({
  dashboard,
  onSaved,
}: {
  dashboard: Dashboard;
  onSaved: () => void;
}) {
  const [name, setName] = useState(dashboard.name);
  const [description, setDescription] = useState(dashboard.description ?? "");
  const [layout, setLayout] = useState(jsonText(dashboard.layout));
  const [dateRange, setDateRange] = useState<DateRangeDraft>(
    draftFromDateRange((dashboard.filters as JsonObject | undefined)?.["dateRange"]),
  );
  const [filters, setFilters] = useState(jsonText(filtersWithoutDateRange(dashboard.filters)));
  const [refresh, setRefresh] = useState(jsonText(dashboard.refresh));
  const [error, setError] = useState<unknown>(null);
  const mutation = useMutation({
    mutationFn: () => {
      const parsedLayout = parseObject(layout, "Layout");
      const parsedFilters = parseObject(filters, "Filters");
      const parsedRefresh = parseObject(refresh, "Refresh");
      const dateIssue = validateDateRangeDraft(dateRange)[0]?.message;
      const firstError =
        dateIssue ?? parsedLayout.error ?? parsedFilters.error ?? parsedRefresh.error;
      if (firstError) return Promise.reject(new Error(firstError));
      // The picker owns the date range; the JSON holds filters / filtersOp.
      const { dateRange: _ignored, ...otherFilters } = parsedFilters.value ?? {};
      const range = dateRangeFromDraft(dateRange);
      return dashboardsApi.update(dashboard._id, {
        name: name.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
        ...(parsedLayout.value ? { layout: parsedLayout.value } : {}),
        filters: { ...otherFilters, ...(range ? { dateRange: range } : {}) },
        ...(parsedRefresh.value ? { refresh: parsedRefresh.value } : {}),
      });
    },
    onSuccess: () => {
      setError(null);
      toast.success("Dashboard saved");
      onSaved();
    },
    onError: setError,
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dashboard settings</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!name.trim()) {
              setError(new Error("Name is required."));
              return;
            }
            mutation.mutate();
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="dashboard-name">Name</Label>
            <Input
              id="dashboard-name"
              value={name}
              maxLength={120}
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dashboard-description">Description</Label>
            <Textarea
              id="dashboard-description"
              value={description}
              maxLength={1000}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <fieldset className="space-y-2">
            <Label className="text-sm font-medium">Default date range</Label>
            <p className="text-xs text-muted-foreground">
              Applies to widgets that do not set their own date range.
            </p>
            <DateRangeFields idPrefix="dashboard" value={dateRange} onChange={setDateRange} />
          </fieldset>
          <details className="rounded-md border p-3">
            <summary className="cursor-pointer text-sm font-medium">
              Advanced: default filters, refresh and layout (JSON)
            </summary>
            <div className="mt-3 space-y-4">
              <JsonField
                id="dashboard-filters"
                label='Default filters JSON ({ "filters": [...], "filtersOp": "and" })'
                value={filters}
                onChange={setFilters}
              />
              <JsonField
                id="dashboard-refresh"
                label="Refresh JSON"
                value={refresh}
                onChange={setRefresh}
              />
              <JsonField
                id="dashboard-layout"
                label="Layout JSON"
                value={layout}
                onChange={setLayout}
              />
            </div>
          </details>
          {error ? <InlineFieldErrors error={error} /> : null}
          {error && !(error instanceof Error && error.message) ? (
            <ErrorState error={error} />
          ) : error instanceof Error ? (
            <p role="alert" className="text-sm text-destructive">
              {error.message}
            </p>
          ) : null}
          <Button type="submit" disabled={mutation.isPending}>
            <Save className="mr-1 h-4 w-4" />
            {mutation.isPending ? "Saving…" : "Save settings"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function JsonField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Textarea
        id={id}
        className="min-h-24 font-mono text-xs"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="{}"
      />
    </div>
  );
}
