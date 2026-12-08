/** Plain-language labels and ready-made charts for the visual widget builder. */
import type { BuilderState } from "@/features/dashboards/builder";
import type {
  DatasetSchemaField,
  DateBucket,
  FilterOp,
  MetricOp,
  NumberFormat,
} from "@/lib/api/types";

export const METRIC_OP_LABELS: Record<string, string> = {
  count: "Count of rows",
  count_non_null: "Count of filled",
  count_distinct: "Count of unique",
  sum: "Sum of",
  avg: "Average of",
  min: "Lowest",
  max: "Highest",
} satisfies Partial<Record<MetricOp, string>>;

export const FILTER_OP_LABELS: Record<string, string> = {
  eq: "is",
  neq: "is not",
  in: "is any of",
  nin: "is none of",
  gt: "is more than",
  gte: "is at least",
  lt: "is less than",
  lte: "is at most",
  exists: "has a value",
} satisfies Partial<Record<FilterOp, string>>;

export const NUMBER_FORMAT_LABELS: Record<NumberFormat, string> = {
  number: "1,234.5",
  integer: "1,235",
  percent: "Percent",
  currency: "Currency",
  compact: "1.2K",
};

export const isNumeric = (field: DatasetSchemaField) =>
  field.type === "number" || field.type === "integer";
export const isDate = (field: DatasetSchemaField) =>
  field.type === "date" || field.type === "datetime";

/** "customer.firstName" → "customer first name". */
export function readable(name: string) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[._-]+/g, " ")
    .trim()
    .toLowerCase();
}

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** A title for a widget the user has not named, e.g. "Sum of amount by region". */
export function suggestedName(state: Pick<BuilderState, "metrics" | "groupBy">) {
  const first = state.metrics[0];
  const measure = !first
    ? "rows"
    : first.ref
      ? readable(first.ref.replace(/^metric:/, "").replace(/@\d+$/, ""))
      : first.alias
        ? readable(first.alias)
        : first.op === "count" && !first.field
          ? "count of rows"
          : `${METRIC_OP_LABELS[first.op] ?? first.op} ${readable(first.field)}`;
  const groups = state.groupBy
    .filter((g) => g.field)
    .map((g) => (g.bucket ? `${readable(g.field)} (${g.bucket})` : readable(g.field)));
  return sentence(
    `${measure.toLowerCase()}${groups.length ? ` by ${groups.join(" and ")}` : ""}`,
  ).slice(0, 120);
}

export interface ChartSuggestion {
  label: string;
  patch: Pick<BuilderState, "name" | "type" | "metrics" | "groupBy"> & { limit?: string };
}

// Columns that identify a row rather than describe it: poor totals and groups.
const IDENTIFIER = /(^|[._-])(_?id|uuid|guid|key|v|zip|phone|url|email|password|token)$|[a-z]Id$/i;

/** Charts that make sense for a dataset's columns, most useful first. */
export function suggestCharts(
  fields: DatasetSchemaField[],
  dateField?: string | null,
): ChartSuggestion[] {
  const usable = fields.filter((f) => !IDENTIFIER.test(f.name));
  const number = usable.find(isNumeric);
  const date = usable.find((f) => f.name === dateField) ?? usable.find(isDate);
  const categories = usable.filter((f) => f.type === "string" || f.type === "boolean");
  const measure = number
    ? { op: "sum" as MetricOp, field: number.name, alias: "" }
    : { op: "count" as MetricOp, field: "", alias: "" };
  const what = number ? totalOf(readable(number.name)) : "Number of rows";
  const month: DateBucket = "month";

  const out: ChartSuggestion[] = [];
  const add = (
    label: string,
    type: BuilderState["type"],
    groupBy: BuilderState["groupBy"],
    metrics: BuilderState["metrics"] = [measure],
    limit?: string,
  ) =>
    out.push({
      label,
      patch: { name: label, type, metrics, groupBy, ...(limit ? { limit } : {}) },
    });

  add(what, "kpi", []);
  if (date) add(`${what} by month`, "area", [{ field: date.name, bucket: month }]);
  for (const category of categories.slice(0, 2))
    add(
      `${what} by ${readable(category.name)}`,
      "bar",
      [{ field: category.name, bucket: "" }],
      [measure],
      "10",
    );
  if (number) add("Number of rows", "kpi", [], [{ op: "count", field: "", alias: "" }]);
  return out;
}

/** "Total revenue", but "Order total" for a column already named as a total. */
function totalOf(column: string) {
  return /\btotal\b/i.test(column)
    ? column.charAt(0).toUpperCase() + column.slice(1)
    : `Total ${column}`;
}
