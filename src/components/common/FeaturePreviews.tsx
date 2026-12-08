import { BellRing, Check, FileSpreadsheet, Hash, Sparkles, Type } from "lucide-react";
import type { ReactNode } from "react";

import { PreviewTile, RegionBars, TrendChart } from "@/components/common/ProductPreview";
import { cn } from "@/lib/utils";

/*
 * Illustrations of single product screens for the public homepage. They mirror
 * the real screens, use sample figures and contain no interactive controls.
 */

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <figure
      role="img"
      aria-label={label}
      className="min-w-0 overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-lifted"
    >
      <div aria-hidden="true">{children}</div>
    </figure>
  );
}

const COLLECTIONS = [
  ["orders", true],
  ["customers", true],
  ["products", true],
  ["sessions", false],
] as const;

export function ImportPreview() {
  return (
    <Frame label="Sample import screen with three of four database collections selected">
      <div className="border-b border-border bg-card p-5">
        <p className="text-[13px] font-medium">Connection URL</p>
        <p className="mt-2 truncate rounded-md border border-input bg-background px-3 py-2 font-mono text-xs text-muted-foreground">
          mongodb+srv://reader:••••••@cluster.example.net/shop
        </p>
      </div>
      <ul className="divide-y divide-border bg-card px-5">
        {COLLECTIONS.map(([name, selected]) => (
          <li key={name} className="flex items-center gap-3 py-3 text-sm">
            <span
              className={cn(
                "flex h-4 w-4 items-center justify-center rounded border",
                selected ? "border-primary bg-primary text-primary-foreground" : "border-input",
              )}
            >
              {selected ? <Check className="h-3 w-3" /> : null}
            </span>
            <span className="flex-1 font-medium">{name}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between border-t border-border p-4 px-5 text-xs text-muted-foreground">
        3 of 4 selected
        <span className="rounded-md bg-primary px-3 py-2 font-medium text-primary-foreground">
          Import 3 collections
        </span>
      </div>
    </Frame>
  );
}

export function BuilderPreview() {
  return (
    <Frame label="Sample chart builder showing revenue by region with a live preview">
      <div className="grid sm:grid-cols-[13rem_1fr]">
        <div className="space-y-4 border-b border-border bg-card p-5 text-xs sm:border-b-0 sm:border-r">
          {[
            ["Measure", "Sum of order total", Hash],
            ["Split by", "Region", Type],
          ].map(([label, value, Icon]) => {
            const FieldIcon = Icon as typeof Hash;
            return (
              <div key={label as string}>
                <p className="font-medium">{label as string}</p>
                <p className="mt-1.5 flex items-center gap-2 rounded-md border border-input px-2.5 py-2">
                  <FieldIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  {value as string}
                </p>
              </div>
            );
          })}
          <div>
            <p className="font-medium">Chart</p>
            <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-center">
              {["Bar", "Line", "Pie", "Area", "KPI", "Table"].map((type, index) => (
                <span
                  key={type}
                  className={cn(
                    "rounded-md border py-2",
                    index === 0
                      ? "border-primary bg-primary/10 font-medium text-primary"
                      : "border-border text-muted-foreground",
                  )}
                >
                  {type}
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center p-5">
          <PreviewTile title="Revenue by region" className="w-full p-5">
            <RegionBars />
          </PreviewTile>
        </div>
      </div>
    </Frame>
  );
}

export function AskPreview() {
  return (
    <Frame label="Sample question answered with a monthly revenue chart">
      <div className="space-y-4 p-5">
        <p className="ml-auto w-fit rounded-lg bg-primary px-4 py-2.5 text-sm text-primary-foreground">
          How has revenue changed this year?
        </p>
        <p className="flex items-center gap-2 text-sm">
          <Sparkles className="h-4 w-4 text-primary" />
          Revenue by month, from the orders dataset
        </p>
        <PreviewTile title="Revenue by month">
          <TrendChart />
        </PreviewTile>
      </div>
    </Frame>
  );
}

export function MonitorPreview() {
  return (
    <Frame label="Sample alert for refunds and a scheduled weekly report">
      <div className="space-y-3 p-5">
        <div className="rounded-lg border border-border bg-card p-4">
          <div className="flex items-start gap-3">
            <span className="rounded-md bg-warning/20 p-2 text-warning-foreground">
              <BellRing className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Refunds above 50</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                62 refunds, 12 over the threshold
              </p>
            </div>
            <span className="text-xs text-muted-foreground">9:00</span>
          </div>
          <div className="relative mt-5 flex h-24 items-end gap-2">
            <div className="absolute inset-x-0 bottom-[70%] border-t border-dashed border-warning" />
            {[38, 45, 41, 52, 48, 60, 87].map((height, index) => (
              <div
                key={index}
                className={cn("flex-1 rounded-t-sm", index === 6 ? "bg-warning" : "bg-chart-1/30")}
                style={{ height: `${height}%` }}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-lg border border-border bg-card p-4">
          <span className="rounded-md bg-primary/10 p-2 text-primary">
            <FileSpreadsheet className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">Weekly sales summary</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Runs every Monday, XLSX</p>
          </div>
        </div>
      </div>
    </Frame>
  );
}
