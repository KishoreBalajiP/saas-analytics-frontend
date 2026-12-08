import { describe, expect, it } from "vitest";

import { initialState, toWidgetBody } from "./builder";
import { suggestCharts, suggestedName } from "./builderOptions";
import type { DatasetSchemaField } from "@/lib/api/types";

const fields: DatasetSchemaField[] = [
  { name: "_id", type: "string" },
  { name: "customerId", type: "integer" },
  { name: "orderTotal", type: "number" },
  { name: "region", type: "string" },
  { name: "created_at", type: "datetime" },
];

describe("suggestCharts", () => {
  it("offers charts from descriptive columns, never from identifiers", () => {
    const charts = suggestCharts(fields, "created_at");
    expect(charts.map((c) => c.label)).toEqual([
      "Order total",
      "Order total by month",
      "Order total by region",
      "Number of rows",
    ]);
  });

  it("only produces widgets that pass the builder's own checks", () => {
    for (const input of [fields, [], [{ name: "city", type: "string" as const }]]) {
      for (const { patch } of suggestCharts(input)) {
        const { limit: _limit, ...rest } = patch;
        const { issues } = toWidgetBody({ ...initialState(null), datasetId: "c1", ...rest }, input);
        expect(issues).toEqual([]);
      }
    }
  });
});

describe("suggestedName", () => {
  it("describes the measure and the grouping", () => {
    expect(
      suggestedName({
        metrics: [{ op: "sum", field: "orderTotal", alias: "" }],
        groupBy: [{ field: "created_at", bucket: "month" }],
      }),
    ).toBe("Sum of order total by created at (month)");
    expect(suggestedName({ metrics: [], groupBy: [] })).toBe("Rows");
  });
});
