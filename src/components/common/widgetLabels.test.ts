import { describe, expect, it } from "vitest";

import { bucketLabel, columnLabel } from "./widgetLabels";

describe("widget labels", () => {
  it("turns result keys into readable text and keeps names people wrote", () => {
    expect(columnLabel("sum_orderTotal")).toBe("Sum of order total");
    expect(columnLabel("created_at")).toBe("Created at");
    expect(columnLabel("count")).toBe("Count");
    expect(columnLabel("Net GMV (EUR)")).toBe("Net GMV (EUR)");
  });

  it("names month and year buckets and leaves other values alone", () => {
    expect(bucketLabel("2026-03-01", "month")).toBe("Mar 2026");
    expect(bucketLabel("2026-01-01", "year")).toBe("2026");
    expect(bucketLabel("2026-03-01", "day")).toBe("2026-03-01");
    expect(bucketLabel("Europe", "month")).toBe("Europe");
  });
});
