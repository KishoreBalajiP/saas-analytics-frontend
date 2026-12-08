/** Reader-facing text for result columns; the data keys themselves never change. */

const OPERATIONS: Record<string, string> = {
  sum: "Sum of",
  avg: "Average",
  min: "Lowest",
  max: "Highest",
  count: "Count of",
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const spaced = (key: string) =>
  key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[._-]+/g, " ")
    .trim()
    .toLowerCase();

/** "sum_orderTotal" → "Sum of order total", "created_at" → "Created at". */
export function columnLabel(key: string): string {
  // Names people wrote themselves (with spaces) are shown exactly as written.
  if (key.includes(" ")) return key;
  const match = /^(sum|avg|min|max|count)_(.+)$/.exec(key);
  if (match) return `${OPERATIONS[match[1]!]} ${spaced(match[2]!)}`;
  const text = spaced(key);
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : key;
}

/** A bucket start as people say it: "Mar 2026" for months, "2026" for years. */
export function bucketLabel(value: unknown, bucket?: string | null): string {
  const text = String(value);
  const match = /^(\d{4})-(\d{2})-01(?:T.*)?$/.exec(text);
  if (!match) return text;
  if (bucket === "month") return `${MONTHS[Number(match[2]) - 1] ?? match[2]} ${match[1]}`;
  if (bucket === "year") return match[1]!;
  return text;
}
