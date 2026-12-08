import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import {
  AreaChart,
  BarChart3,
  ChevronDown,
  CircleDashed,
  Gauge,
  LineChart,
  Loader2,
  PieChart,
  Plus,
  ScatterChart,
  Table2,
  Wand2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { ErrorState } from "@/components/common/states";
import { WidgetView } from "@/components/common/WidgetView";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import * as analyticsApi from "@/features/analytics/api";
import { DateRangeFields } from "@/features/analytics/components/DateRangeFields";
import { DATE_BUCKET_OPTIONS } from "@/features/analytics/dateRange";
import * as dashboardsApi from "@/features/dashboards/api";
import {
  BUILDER_FILTER_OPS,
  BUILDER_METRIC_OPS,
  NUMBER_FORMATS,
  errorsFor,
  initialState,
  metricAlias,
  previewVisualization,
  toWidgetBody,
  type BuilderIssue,
  type BuilderState,
} from "@/features/dashboards/builder";
import {
  FILTER_OP_LABELS,
  METRIC_OP_LABELS,
  NUMBER_FORMAT_LABELS,
  isDate,
  isNumeric,
  suggestCharts,
  suggestedName,
} from "@/features/dashboards/builderOptions";
import { ALL_WIDGET_TYPES, WIDGET_TYPE_LABELS } from "@/features/dashboards/chartRecommendation";
import * as metricsApi from "@/features/metrics/api";
import { MetricPicker } from "@/features/metrics/components/MetricPicker";
import { useDebounced } from "@/hooks/use-debounced";
import { ApiError } from "@/lib/api/client";
import type {
  AnalyticsResult,
  DatasetSchemaField,
  DateBucket,
  FilterOp,
  MetricOp,
  NumberFormat,
  Widget,
  WidgetType,
} from "@/lib/api/types";
import { cn } from "@/lib/utils";

const selectClass =
  "h-9 w-full min-w-0 rounded-md border border-input bg-card px-2 text-sm disabled:opacity-50";

const TYPE_ICONS: Record<WidgetType, LucideIcon> = {
  kpi: Gauge,
  table: Table2,
  bar: BarChart3,
  line: LineChart,
  area: AreaChart,
  pie: PieChart,
  doughnut: CircleDashed,
  scatter: ScatterChart,
};

const NUMERIC_OPS = new Set<MetricOp>(["sum", "avg"]);

function FieldErrors({ messages }: { messages: string[] }) {
  if (!messages.length) return null;
  return (
    <ul role="alert" className="space-y-0.5 text-xs text-destructive">
      {messages.map((m) => (
        <li key={m}>{m}</li>
      ))}
    </ul>
  );
}

/** A dataset column picker; free text only when the columns are unknown. */
function FieldSelect({
  label,
  value,
  fields,
  onChange,
  emptyLabel = "Choose a field",
  disabled,
}: {
  label: string;
  value: string;
  fields: DatasetSchemaField[];
  onChange: (value: string) => void;
  emptyLabel?: string;
  disabled?: boolean;
}) {
  if (!fields.length && !disabled)
    return (
      <Input
        aria-label={label}
        placeholder="Field name"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    );
  return (
    <select
      aria-label={label}
      className={selectClass}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">{emptyLabel}</option>
      {/* A saved field that has since left the dataset stays visible. */}
      {value && !fields.some((f) => f.name === value) ? <option>{value}</option> : null}
      {fields.map((f) => (
        <option key={f.name} value={f.name}>
          {f.displayName || f.name}
        </option>
      ))}
    </select>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <fieldset className="min-w-0 space-y-2 border-t border-border pt-4">
      <legend className="sr-only">{title}</legend>
      <div aria-hidden="true">
        <p className="text-sm font-semibold">{title}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      {children}
    </fieldset>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      className="h-9 w-8 shrink-0 text-muted-foreground"
      aria-label={label}
      onClick={onClick}
    >
      <X className="h-4 w-4" />
    </Button>
  );
}

/**
 * Visual widget builder (vizbuilder): pick a dataset, start from a suggested
 * chart or choose the measures and groups, and watch the chart update on
 * real data. Server field errors are shown next to the section they concern.
 */
export function WidgetBuilder({
  dashboardId,
  widget,
  connectors,
  onSaved,
}: {
  dashboardId: string;
  widget: Widget | null;
  connectors: Array<{ _id: string; name: string }>;
  /** The saved widget, and its data when the preview already loaded it. */
  onSaved: (saved: Widget, result?: AnalyticsResult) => void;
}) {
  const [state, setState] = useState<BuilderState>(() => {
    const start = initialState(widget);
    // With one dataset there is nothing to choose.
    return !widget && connectors.length === 1 ? { ...start, datasetId: connectors[0]!._id } : start;
  });
  const [issues, setIssues] = useState<BuilderIssue[]>([]);
  const [serverError, setServerError] = useState<unknown>(null);

  const schemaQuery = useQuery({
    queryKey: ["dashboards", "dataset-schema", state.datasetId],
    queryFn: () => dashboardsApi.datasetSchema(state.datasetId),
    enabled: !!state.datasetId,
  });
  // Saved metrics: only approved ones on the chosen dataset are offered.
  const metricsQuery = useQuery({
    queryKey: ["metrics", "list", "approved"],
    queryFn: () => metricsApi.list({ status: "approved", limit: 100 }),
    enabled: state.type !== "table",
  });
  const datasetMetrics = (metricsQuery.data?.data ?? []).filter(
    (m) => m.status === "approved" && (!state.datasetId || m.connectorId === state.datasetId),
  );
  const fields = useMemo(() => schemaQuery.data?.fields ?? [], [schemaQuery.data]);
  const dateFields = fields.filter(isDate).map((f) => f.name);
  const suggestions = useMemo(
    () => (fields.length ? suggestCharts(fields, schemaQuery.data?.dateField) : []),
    [fields, schemaQuery.data?.dateField],
  );

  const update = (patch: Partial<BuilderState>) => {
    setIssues([]);
    setServerError(null);
    setState((s) => ({ ...s, ...patch }));
  };
  const errs = (prefix: string) => [
    ...errorsFor(issues, prefix),
    ...errorsFor(serverError, prefix),
  ];

  const autoName = suggestedName(state);
  const draft = toWidgetBody({ ...state, name: state.name.trim() || autoName }, fields);

  // Live preview: the chart follows the form once it describes a valid query.
  const { name: _name, ...shape } = draft.body;
  const draftKey = draft.issues.length ? "" : JSON.stringify(shape);
  const settledKey = useDebounced(draftKey, 350);
  const previewQuery = useQuery({
    queryKey: ["dashboards", "preview", settledKey],
    queryFn: async () => {
      const body = JSON.parse(settledKey) as typeof shape;
      const { result } = await analyticsApi.runQuery({
        ...body.query,
        connectorIds: [body.datasetId],
        limit: 50,
      });
      return {
        type: body.type,
        result: {
          ...result,
          visualization: previewVisualization(body.type, body.query, body.visualization),
        } as AnalyticsResult,
      };
    },
    enabled: !!settledKey,
    placeholderData: keepPreviousData,
    retry: false,
  });
  const preview = draftKey ? previewQuery.data : undefined;
  const refreshing = !!draftKey && (previewQuery.isFetching || settledKey !== draftKey);

  const saveMutation = useMutation({
    mutationFn: () => {
      setIssues(draft.issues);
      if (draft.issues.length) return Promise.reject(new Error("Fix the highlighted fields."));
      // A new widget gets the next free grid slot from the server; an edited
      // one keeps its place (widgets are moved and resized on the canvas).
      return widget
        ? dashboardsApi.updateWidget(dashboardId, widget._id, {
            ...draft.body,
            ...(widget.position ? { position: widget.position } : {}),
          })
        : dashboardsApi.createWidget(dashboardId, draft.body);
    },
    onSuccess: (saved) => {
      setServerError(null);
      toast.success(widget ? "Widget updated" : "Widget added");
      onSaved(saved, refreshing ? undefined : preview?.result);
    },
    onError: (error) => setServerError(error),
  });

  const dimensions = state.groupBy.map((g) => g.field).filter(Boolean);
  const setMetric = (i: number, patch: Partial<BuilderState["metrics"][number]>) =>
    update({ metrics: state.metrics.map((m, j) => (j === i ? { ...m, ...patch } : m)) });
  const setGroup = (i: number, patch: Partial<BuilderState["groupBy"][number]>) =>
    update({ groupBy: state.groupBy.map((g, j) => (j === i ? { ...g, ...patch } : g)) });
  const setFilter = (i: number, patch: Partial<BuilderState["filters"][number]>) =>
    update({ filters: state.filters.map((f, j) => (j === i ? { ...f, ...patch } : f)) });

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        saveMutation.mutate();
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="builder-dataset">Dataset</Label>
        <select
          id="builder-dataset"
          className={selectClass}
          value={state.datasetId}
          onChange={(e) => {
            // Fields belong to one dataset, so a new one starts clean.
            const { name, type, spec } = state;
            update({ ...initialState(null), name, type, spec, datasetId: e.target.value });
          }}
        >
          <option value="">Select a dataset</option>
          {connectors.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <FieldErrors messages={[...errs("datasetId"), ...errs("query.connectorIds")]} />
        {schemaQuery.isError ? (
          <p className="text-xs text-muted-foreground">
            The columns could not be loaded, so type field names instead.
          </p>
        ) : null}
      </div>

      {!widget && suggestions.length ? (
        <div className="space-y-2">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" /> Start from a suggestion
          </p>
          <div className="flex flex-wrap gap-1.5">
            {suggestions.map(({ label, patch: { limit, ...patch } }) => {
              const Icon = TYPE_ICONS[patch.type];
              return (
                <button
                  key={`${label}-${patch.type}`}
                  type="button"
                  onClick={() => update({ ...patch, spec: { ...state.spec, limit: limit ?? "" } })}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-2.5 py-1.5 text-left text-xs font-medium transition-colors hover:border-primary/50 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Icon className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      <section
        aria-label="Widget preview"
        aria-busy={refreshing}
        className="relative min-h-44 rounded-lg border border-border bg-background p-3"
      >
        {refreshing && preview ? (
          <Loader2 className="absolute right-3 top-3 z-10 h-4 w-4 animate-spin text-muted-foreground" />
        ) : null}
        {draftKey && previewQuery.isError && !refreshing ? (
          <p role="alert" className="text-sm text-destructive">
            {previewQuery.error instanceof Error
              ? previewQuery.error.message
              : "The preview could not be loaded."}
          </p>
        ) : preview ? (
          <div className={cn("transition-opacity", refreshing && "opacity-50")}>
            <p className="mb-3 truncate pr-6 text-sm font-semibold">
              {state.name.trim() || autoName}
            </p>
            <div className="max-h-72 overflow-auto">
              <WidgetView type={preview.type} result={preview.result} height={200} />
            </div>
          </div>
        ) : refreshing ? (
          <Skeleton className="h-36 w-full" />
        ) : (
          <p className="flex h-36 items-center justify-center px-6 text-center text-sm text-muted-foreground">
            {!state.datasetId
              ? "Choose a dataset to see your chart here."
              : suggestions.length && !widget && !dimensions.length && !issues.length
                ? "Pick a suggestion above, or choose the columns below."
                : (draft.issues[0]?.message ?? "Your chart appears here.")}
          </p>
        )}
      </section>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-semibold">Chart type</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {ALL_WIDGET_TYPES.map((type) => {
            const Icon = TYPE_ICONS[type];
            return (
              <label
                key={type}
                className={cn(
                  "flex cursor-pointer flex-col items-center gap-1 rounded-md border py-2 text-xs transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                  state.type === type
                    ? "border-primary bg-primary/5 font-medium text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                <input
                  type="radio"
                  name="builder-type"
                  className="sr-only"
                  checked={state.type === type}
                  onChange={() =>
                    // A KPI is one number, so it cannot keep its groups.
                    update({ type, ...(type === "kpi" ? { groupBy: [] } : {}) })
                  }
                />
                <Icon className="h-4 w-4" aria-hidden="true" />
                {WIDGET_TYPE_LABELS[type]}
              </label>
            );
          })}
        </div>
      </fieldset>

      <Section title="Measure" hint="The number to show. Leave empty to count rows.">
        {state.metrics.map((m, i) =>
          m.ref ? (
            <div
              key={i}
              className="flex items-center justify-between gap-2 rounded-md bg-muted pl-3 text-sm"
            >
              <span className="truncate">
                Saved metric <span className="font-medium">{metricAlias(m)}</span>
              </span>
              <RemoveButton
                label={`Remove metric ${i + 1}`}
                onClick={() => update({ metrics: state.metrics.filter((_, j) => j !== i) })}
              />
            </div>
          ) : (
            <div key={i} className="flex gap-1.5">
              <select
                aria-label={`Metric ${i + 1} aggregation`}
                className={selectClass}
                value={m.op}
                onChange={(e) => {
                  const op = e.target.value as MetricOp;
                  const field = fields.find((f) => f.name === m.field);
                  const keep =
                    op !== "count" && !(NUMERIC_OPS.has(op) && field && !isNumeric(field));
                  setMetric(i, { op, field: keep ? m.field : "" });
                }}
              >
                {BUILDER_METRIC_OPS.map((op) => (
                  <option key={op} value={op}>
                    {METRIC_OP_LABELS[op] ?? op}
                  </option>
                ))}
              </select>
              <FieldSelect
                label={`Metric ${i + 1} field`}
                value={m.field}
                fields={NUMERIC_OPS.has(m.op) ? fields.filter(isNumeric) : fields}
                disabled={m.op === "count"}
                emptyLabel={m.op === "count" ? "All rows" : "Choose a field"}
                onChange={(field) => setMetric(i, { field })}
              />
              <RemoveButton
                label={`Remove metric ${i + 1}`}
                onClick={() => update({ metrics: state.metrics.filter((_, j) => j !== i) })}
              />
            </div>
          ),
        )}
        <FieldErrors messages={errs("query.metrics")} />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            update({ metrics: [...state.metrics, { op: "count", field: "", alias: "" }] })
          }
        >
          <Plus className="h-3.5 w-3.5" /> Add measure
        </Button>
        {state.type !== "table" ? (
          <MetricPicker
            metrics={datasetMetrics}
            onPick={(ref) =>
              update({ metrics: [...state.metrics, { op: "count", field: "", alias: "", ref }] })
            }
          />
        ) : null}
      </Section>

      {state.type !== "kpi" || state.groupBy.length ? (
        <Section title="Group by" hint="Split the number by a category or over time.">
          {state.groupBy.map((g, i) => {
            const field = fields.find((f) => f.name === g.field);
            return (
              <div key={i} className="flex gap-1.5">
                <FieldSelect
                  label={`Group ${i + 1} field`}
                  value={g.field}
                  fields={fields}
                  onChange={(name) => {
                    const next = fields.find((f) => f.name === name);
                    // Raw timestamps are almost all different: start with months.
                    setGroup(i, {
                      field: name,
                      bucket: next ? (isDate(next) ? g.bucket || "month" : "") : g.bucket,
                    });
                  }}
                />
                {!field || isDate(field) || g.bucket ? (
                  <select
                    aria-label={`Group ${i + 1} date bucket`}
                    className={selectClass}
                    value={g.bucket}
                    onChange={(e) => setGroup(i, { bucket: e.target.value as DateBucket | "" })}
                  >
                    <option value="">Exact value</option>
                    {DATE_BUCKET_OPTIONS.map((b) => (
                      <option key={b.value} value={b.value}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                ) : null}
                <RemoveButton
                  label={`Remove group ${i + 1}`}
                  onClick={() => update({ groupBy: state.groupBy.filter((_, j) => j !== i) })}
                />
              </div>
            );
          })}
          <FieldErrors messages={errs("query.groupBy")} />
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => update({ groupBy: [...state.groupBy, { field: "", bucket: "" }] })}
          >
            <Plus className="h-3.5 w-3.5" /> Add group
          </Button>
        </Section>
      ) : null}

      <Section title="Filters" hint="Only include the rows that match.">
        {state.filters.map((f, i) => (
          <div key={i} className="space-y-1.5 rounded-md bg-muted/60 p-2">
            <div className="flex gap-1.5">
              <FieldSelect
                label={`Filter ${i + 1} field`}
                value={f.field}
                fields={fields}
                onChange={(field) => setFilter(i, { field })}
              />
              <RemoveButton
                label={`Remove filter ${i + 1}`}
                onClick={() => update({ filters: state.filters.filter((_, j) => j !== i) })}
              />
            </div>
            <div className="flex gap-1.5">
              <select
                aria-label={`Filter ${i + 1} operator`}
                className={selectClass}
                value={f.op}
                onChange={(e) => {
                  const op = e.target.value as FilterOp;
                  const toggled = (op === "exists") !== (f.op === "exists");
                  setFilter(i, {
                    op,
                    ...(toggled ? { value: op === "exists" ? "true" : "" } : {}),
                  });
                }}
              >
                {BUILDER_FILTER_OPS.map((op) => (
                  <option key={op} value={op}>
                    {FILTER_OP_LABELS[op] ?? op}
                  </option>
                ))}
              </select>
              {f.op === "exists" ? (
                <select
                  aria-label={`Filter ${i + 1} value`}
                  className={selectClass}
                  value={f.value}
                  onChange={(e) => setFilter(i, { value: e.target.value })}
                >
                  <option value="true">Yes</option>
                  <option value="false">No</option>
                </select>
              ) : (
                <Input
                  aria-label={`Filter ${i + 1} value`}
                  placeholder={f.op === "in" || f.op === "nin" ? "a, b, c" : "Value"}
                  value={f.value}
                  onChange={(e) => setFilter(i, { value: e.target.value })}
                />
              )}
            </div>
          </div>
        ))}
        <FieldErrors messages={errs("query.filters")} />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() =>
            update({ filters: [...state.filters, { field: "", op: "eq", value: "" }] })
          }
        >
          <Plus className="h-3.5 w-3.5" /> Add filter
        </Button>
      </Section>

      <Section title="Date range">
        <DateRangeFields
          idPrefix="builder"
          value={state.dateRange}
          onChange={(dateRange) =>
            update({
              dateRange: {
                ...dateRange,
                field: dateRange.field || (dateRange.preset ? (dateFields[0] ?? "") : ""),
              },
            })
          }
          fieldSuggestions={dateFields}
        />
        <FieldErrors messages={errs("query.dateRange")} />
      </Section>

      <details
        className="group border-t border-border pt-4"
        open={errs("visualization").length > 0}
      >
        <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-semibold">
          Display options
          <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {dimensions.length > 1 && state.type !== "table" ? (
            <div className="space-y-1">
              <Label htmlFor="builder-x">Horizontal axis</Label>
              <select
                id="builder-x"
                className={selectClass}
                value={state.spec.xField}
                onChange={(e) => update({ spec: { ...state.spec, xField: e.target.value } })}
              >
                <option value="">First group</option>
                {dimensions.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
          <div className="space-y-1">
            <Label htmlFor="builder-format">Number format</Label>
            <select
              id="builder-format"
              className={selectClass}
              value={state.spec.numberFormat}
              onChange={(e) =>
                update({ spec: { ...state.spec, numberFormat: e.target.value as NumberFormat } })
              }
            >
              {NUMBER_FORMATS.map((f) => (
                <option key={f} value={f}>
                  {NUMBER_FORMAT_LABELS[f]}
                </option>
              ))}
            </select>
          </div>
          {state.spec.numberFormat === "currency" ? (
            <div className="space-y-1">
              <Label htmlFor="builder-currency">Currency</Label>
              <Input
                id="builder-currency"
                maxLength={3}
                placeholder="USD"
                value={state.spec.currency}
                onChange={(e) => update({ spec: { ...state.spec, currency: e.target.value } })}
              />
            </div>
          ) : (
            <div className="space-y-1">
              <Label htmlFor="builder-unit">Unit</Label>
              <Input
                id="builder-unit"
                maxLength={16}
                placeholder="e.g. orders"
                value={state.spec.unit}
                onChange={(e) => update({ spec: { ...state.spec, unit: e.target.value } })}
              />
            </div>
          )}
          {state.type === "bar" || state.type === "pie" || state.type === "doughnut" ? (
            <>
              <div className="space-y-1">
                <Label htmlFor="builder-limit">Show the top</Label>
                <Input
                  id="builder-limit"
                  type="number"
                  min={1}
                  max={50}
                  placeholder="All"
                  value={state.spec.limit}
                  onChange={(e) => update({ spec: { ...state.spec, limit: e.target.value } })}
                />
              </div>
              <label className="flex items-center gap-2 self-end pb-2 text-sm">
                <input
                  type="checkbox"
                  checked={state.spec.showOther}
                  onChange={(e) => update({ spec: { ...state.spec, showOther: e.target.checked } })}
                />
                Group the rest as “Other”
              </label>
            </>
          ) : null}
          {state.type === "table" ? (
            <div className="space-y-1">
              <Label htmlFor="builder-page-size">Rows per page</Label>
              <Input
                id="builder-page-size"
                type="number"
                min={1}
                max={200}
                value={state.spec.pageSize}
                onChange={(e) => update({ spec: { ...state.spec, pageSize: e.target.value } })}
              />
            </div>
          ) : null}
        </div>
        <FieldErrors messages={errs("visualization")} />
      </details>

      <div className="space-y-1.5 border-t border-border pt-4">
        <Label htmlFor="builder-name">Title</Label>
        <Input
          id="builder-name"
          value={state.name}
          maxLength={120}
          placeholder={autoName}
          onChange={(e) => update({ name: e.target.value })}
        />
        <FieldErrors messages={errs("name")} />
      </div>

      {serverError &&
      !issues.length &&
      !(serverError instanceof ApiError && serverError.errors?.length) ? (
        <ErrorState error={serverError} />
      ) : null}

      <div className="sticky bottom-0 -mx-5 -mb-5 border-t border-border bg-card px-5 py-3">
        <Button type="submit" className="w-full" disabled={saveMutation.isPending}>
          {saveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {saveMutation.isPending ? "Saving…" : widget ? "Save changes" : "Add to dashboard"}
        </Button>
      </div>
    </form>
  );
}
