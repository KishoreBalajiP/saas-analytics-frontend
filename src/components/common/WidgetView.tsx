import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import type { AnalyticsResult, ResolvedVisualization, WidgetType } from "@/lib/api/types";
import { EmptyState } from "@/components/common/states";
import {
  axesOf,
  formatCell,
  makeNumberFormatter,
  numericKeys,
} from "@/components/common/widgetAxes";
import { bucketLabel, columnLabel } from "@/components/common/widgetLabels";

// Tokens are full oklch() colors, so they are used directly (wrapping them in
// hsl() produced an invalid color and unfilled charts).
const PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

// Shared chart styling: quiet axes, horizontal grid, card-styled tooltip.
const AXIS = {
  axisLine: false,
  tickLine: false,
  tick: { fontSize: 11, fill: "var(--muted-foreground)" },
} as const;
const GRID = { stroke: "var(--border)", vertical: false } as const;
const TOOLTIP_STYLE = {
  contentStyle: {
    background: "var(--popover)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    boxShadow: "0 8px 24px oklch(0.22 0.05 250 / 0.12)",
    fontSize: 12,
    color: "var(--popover-foreground)",
  },
  labelStyle: { fontWeight: 600, marginBottom: 4, color: "var(--popover-foreground)" },
  cursor: { fill: "var(--muted)", opacity: 0.6 },
} as const;
const LEGEND_STYLE = {
  wrapperStyle: { fontSize: 12, paddingTop: 8 },
  iconType: "circle",
  iconSize: 8,
  // Text keeps the text colour; the dot carries the series colour.
  formatter: (value: unknown) => (
    <span style={{ color: "var(--muted-foreground)" }}>{String(value)}</span>
  ),
} as const;

/** Slice value in the text colour, just outside the ring. */
function sliceLabel(
  props: { x?: number; y?: number; textAnchor?: string; value?: unknown },
  format: (value: unknown) => string,
) {
  return (
    <text
      x={props.x}
      y={props.y}
      textAnchor={props.textAnchor as "start" | "middle" | "end"}
      dominantBaseline="central"
      fontSize={12}
      fontWeight={500}
      fill="var(--foreground)"
    >
      {format(props.value)}
    </text>
  );
}

type Row = Record<string, unknown>;

/**
 * A cell value: grouped rows are flat, raw connector rows keep their fields
 * under `data` (the result columns name those data keys).
 */
/** Raw rows as flat field maps (KPI and chart axes read top-level keys). */
function flattenRow(row: Row): Row {
  const data = row["data"];
  if (!data || typeof data !== "object" || Array.isArray(data)) return row;
  const rest: Row = {};
  for (const [key, value] of Object.entries(row)) {
    if (key !== "data" && !key.startsWith("_") && key !== "tenantId") rest[key] = value;
  }
  return { ...rest, ...(data as Row) };
}

export function cellValue(row: Row, column: string): unknown {
  if (column in row) return row[column];
  const data = row["data"];
  return data && typeof data === "object" && !Array.isArray(data)
    ? (data as Row)[column]
    : undefined;
}

function columnsOf(result: AnalyticsResult) {
  if (result.columns?.length) return result.columns;
  const first = result.rows?.[0];
  return first ? Object.keys(first).filter((k) => !k.startsWith("__")) : [];
}

/** Category labels are strings; nulls follow the spec's null handling. */
function chartRows(
  rows: Row[],
  nameKey: string,
  valueKeys: string[],
  viz?: ResolvedVisualization | null,
) {
  const nulls = viz?.nullHandling ?? "skip";
  const out: Row[] = [];
  for (const row of rows) {
    const label = row[nameKey];
    if ((label === null || label === undefined) && nulls === "skip" && viz) continue;
    const copy: Row = {
      ...row,
      [nameKey]:
        label === null || label === undefined ? "(empty)" : bucketLabel(label, viz?.xBucket),
    };
    if (nulls === "zero") for (const key of valueKeys) if (copy[key] === null) copy[key] = 0;
    out.push(copy);
  }
  return out;
}

function axisLabel(result: AnalyticsResult | undefined, viz?: ResolvedVisualization | null) {
  if (!viz?.xField) return undefined;
  if (viz.xBucket)
    return `${columnLabel(viz.xField)} (by ${viz.xBucket}, ${result?.timezone ?? "UTC"})`;
  return columnLabel(viz.xField);
}

function Footnotes({ result }: { result: AnalyticsResult }) {
  const excluded = Object.entries(result.excluded ?? result.provenance?.excluded ?? {});
  const topN = result.topN;
  if (!excluded.length && !topN) return null;
  return (
    <div className="mt-2 space-y-0.5 text-xs text-muted-foreground">
      {topN ? (
        <p>
          Top {Math.min(topN.limit, topN.of)} of {topN.of}
          {topN.other ? " (rest grouped as Other)" : ""}
        </p>
      ) : null}
      {excluded.map(([key, n]) => (
        <p key={key}>
          {n.toLocaleString()} non-numeric value{n === 1 ? "" : "s"} excluded from {key}
        </p>
      ))}
    </div>
  );
}

export function WidgetView({
  type,
  result,
  height = 260,
  onPageChange,
}: {
  type: WidgetType;
  result: AnalyticsResult | undefined;
  height?: number;
  /** Table paging (vizbuilder): called with the requested page. */
  onPageChange?: (page: number) => void;
}) {
  const rows = useMemo(() => (result?.rows ?? []).map(flattenRow), [result?.rows]);
  const viz = result?.visualization ?? null;
  const fmt = makeNumberFormatter(viz);

  if (!rows.length) {
    return (
      <EmptyState
        title="No data returned"
        description="The query executed successfully but matched no rows."
      />
    );
  }

  if (type === "kpi") {
    const row = rows[0] ?? {};
    const metricKey = viz?.measures[0] ?? numericKeys(rows)[0] ?? Object.keys(row)[0];
    const value = metricKey ? row[metricKey] : undefined;
    return (
      <div>
        <div className="font-display text-4xl font-semibold tracking-tight tabular-nums text-foreground">
          {fmt(value)}
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {metricKey ? columnLabel(metricKey) : "Value"}
        </p>
        <Footnotes result={result!} />
      </div>
    );
  }

  if (type === "table") {
    const columns = viz?.columns?.length ? viz.columns : columnsOf(result!);
    const measures = new Set(viz?.measures ?? []);
    const numeric = new Set([...measures, ...numericKeys(rows)]);
    const page = result?.page ?? 1;
    const pages = result?.pages ?? 1;
    return (
      <div className="max-w-full overflow-x-auto rounded-md border border-border">
        <Table className="min-w-full">
          <TableHeader>
            <TableRow>
              {columns.map((column) => (
                <TableHead
                  key={column}
                  className={`whitespace-nowrap ${numeric.has(column) ? "text-right" : ""}`}
                >
                  {column}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice(0, 50).map((row, index) => (
              <TableRow key={index}>
                {columns.map((column) => {
                  const value = cellValue(row, column);
                  const text = measures.has(column) ? fmt(value) : formatCell(value);
                  return (
                    <TableCell
                      key={column}
                      className={
                        numeric.has(column)
                          ? "max-w-[16rem] truncate py-2 text-right text-sm tabular-nums"
                          : "max-w-[16rem] truncate py-2 text-sm"
                      }
                      title={String(text)}
                    >
                      {text}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {onPageChange && pages > 1 ? (
          <div className="mt-2 flex items-center justify-end gap-2 text-xs text-muted-foreground">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              Previous
            </Button>
            <span>
              Page {page} of {pages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={page >= pages}
              onClick={() => onPageChange(page + 1)}
            >
              Next
            </Button>
          </div>
        ) : null}
        <Footnotes result={result!} />
      </div>
    );
  }

  const { nameKey, valueKeys } = axesOf(rows, viz);
  const data = chartRows(rows, nameKey, valueKeys, viz);
  const xLabel = axisLabel(result, viz);

  if (!valueKeys.length) {
    return (
      <EmptyState
        title="No numeric metric"
        description="Charts need at least one numeric metric in the query result."
      />
    );
  }

  if (type === "scatter") {
    const [xKey, yKey] = valueKeys;
    if (!xKey || !yKey) {
      return (
        <EmptyState
          title="Two metrics needed"
          description="A scatter chart plots one numeric metric against another."
        />
      );
    }
    return (
      <div>
        <ResponsiveContainer width="100%" height={height}>
          <ScatterChart margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid {...GRID} />
            <XAxis
              {...AXIS}
              type="number"
              dataKey={xKey}
              name={columnLabel(xKey)}
              tickFormatter={(v) => fmt(v)}
            />
            <YAxis
              {...AXIS}
              type="number"
              dataKey={yKey}
              name={columnLabel(yKey)}
              width={56}
              tickFormatter={(v) => fmt(v)}
            />
            <Tooltip {...TOOLTIP_STYLE} formatter={(v) => fmt(v)} />
            <Scatter name={nameKey} data={data} fill={PALETTE[0]} />
          </ScatterChart>
        </ResponsiveContainer>
        <Footnotes result={result!} />
      </div>
    );
  }

  if (type === "pie" || type === "doughnut") {
    const key = valueKeys[0]!;
    return (
      <div>
        <ResponsiveContainer width="100%" height={height}>
          <PieChart>
            <Tooltip {...TOOLTIP_STYLE} formatter={(v) => fmt(v)} />
            <Legend {...LEGEND_STYLE} />
            <Pie
              data={data}
              dataKey={key}
              nameKey={nameKey}
              outerRadius="78%"
              paddingAngle={type === "doughnut" ? 2 : 0}
              stroke="var(--card)"
              strokeWidth={2}
              {...(type === "doughnut" ? { innerRadius: "52%" } : {})}
              label={data.length <= 6 ? (props) => sliceLabel(props, (v) => String(fmt(v))) : false}
              labelLine={false}
            >
              {data.map((_, index) => (
                <Cell key={index} fill={PALETTE[index % PALETTE.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <Footnotes result={result!} />
      </div>
    );
  }

  if (type === "line" || type === "area") {
    const Chart = type === "line" ? LineChart : AreaChart;
    return (
      <div>
        <ResponsiveContainer width="100%" height={height}>
          <Chart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
            <CartesianGrid {...GRID} />
            <XAxis {...AXIS} dataKey={nameKey} minTickGap={16} />
            <YAxis {...AXIS} width={56} tickFormatter={(v) => fmt(v)} />
            <Tooltip
              {...TOOLTIP_STYLE}
              cursor={{ stroke: "var(--border)" }}
              formatter={(v) => fmt(v)}
            />
            {valueKeys.length > 1 ? <Legend {...LEGEND_STYLE} /> : null}
            {valueKeys.map((key, index) =>
              type === "line" ? (
                <Line
                  key={key}
                  name={columnLabel(key)}
                  type="monotone"
                  dataKey={key}
                  stroke={PALETTE[index % PALETTE.length]}
                  strokeWidth={2}
                  dot={data.length <= 12 ? { r: 3, strokeWidth: 0 } : false}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--card)" }}
                />
              ) : (
                <Area
                  key={key}
                  name={columnLabel(key)}
                  type="monotone"
                  dataKey={key}
                  stroke={PALETTE[index % PALETTE.length]}
                  strokeWidth={2}
                  fill={PALETTE[index % PALETTE.length]}
                  fillOpacity={0.15}
                />
              ),
            )}
          </Chart>
        </ResponsiveContainer>
        {xLabel ? <p className="text-center text-xs text-muted-foreground">{xLabel}</p> : null}
        <Footnotes result={result!} />
      </div>
    );
  }

  return (
    <div>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid {...GRID} />
          <XAxis {...AXIS} dataKey={nameKey} minTickGap={8} />
          <YAxis {...AXIS} width={56} tickFormatter={(v) => fmt(v)} />
          <Tooltip {...TOOLTIP_STYLE} formatter={(v) => fmt(v)} />
          {valueKeys.length > 1 ? <Legend {...LEGEND_STYLE} /> : null}
          {valueKeys.map((key, index) => (
            <Bar
              key={key}
              name={columnLabel(key)}
              dataKey={key}
              fill={PALETTE[index % PALETTE.length]}
              radius={[4, 4, 0, 0]}
              maxBarSize={48}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
      {xLabel ? <p className="text-center text-xs text-muted-foreground">{xLabel}</p> : null}
      <Footnotes result={result!} />
    </div>
  );
}
