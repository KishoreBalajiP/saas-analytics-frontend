import {
  Activity,
  BarChart3,
  Database,
  FileText,
  LayoutDashboard,
  ShieldAlert,
} from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/*
 * Illustrations of the product with sample figures, used on public pages.
 * Plain SVG/HTML so they render on the server and need no chart library.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const REVENUE = [42, 47, 45, 54, 58, 55, 64, 69, 67, 76, 81, 88];
const REGIONS = [
  { name: "North America", value: 38 },
  { name: "Europe", value: 29 },
  { name: "Asia Pacific", value: 21 },
  { name: "Latin America", value: 12 },
];
const PRODUCTS = [
  ["Monitor arm", "504", "$29,736"],
  ["Desk lamp", "486", "$23,814"],
  ["Keyboard", "351", "$17,550"],
  ["Laptop stand", "240", "$11,760"],
];

export function TrendChart() {
  const x = (i: number) => (i / (REVENUE.length - 1)) * 600;
  const y = (v: number) => 180 - (v / 100) * 180;
  const path = REVENUE.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(
    " ",
  );
  return (
    <div>
      <div className="flex gap-3">
        <div className="flex h-36 w-9 flex-col justify-between text-right text-[11px] leading-none tabular-nums text-muted-foreground sm:h-44">
          {["$100k", "$75k", "$50k", "$25k", "$0"].map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
        <svg
          viewBox="0 0 600 180"
          preserveAspectRatio="none"
          className="h-36 min-w-0 flex-1 overflow-visible sm:h-44"
          aria-hidden="true"
        >
          {[0, 45, 90, 135, 180].map((at) => (
            <line
              key={at}
              x1="0"
              x2="600"
              y1={at}
              y2={at}
              stroke="var(--border)"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <path d={`${path} L600 180 L0 180 Z`} fill="var(--chart-1)" fillOpacity="0.1" />
          <path
            d={path}
            fill="none"
            stroke="var(--chart-1)"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div className="relative ml-12 mt-2 h-4 text-[11px] text-muted-foreground">
        {MONTHS.map((month, index) => (
          <span
            key={month}
            className={cn(
              "absolute",
              index === MONTHS.length - 1 ? "-translate-x-full" : index > 0 && "-translate-x-1/2",
            )}
            style={{ left: `${(index / (MONTHS.length - 1)) * 100}%` }}
          >
            <span className="hidden sm:inline">{month}</span>
            <span className="sm:hidden">{month[0]}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function RegionBars() {
  return (
    <ul className="space-y-3.5">
      {REGIONS.map((region) => (
        <li key={region.name}>
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">{region.name}</span>
            <span className="font-medium tabular-nums">{region.value}%</span>
          </div>
          <div className="mt-1.5 h-2 rounded-sm bg-muted">
            <div
              className="h-2 rounded-sm bg-chart-1"
              style={{ width: `${(region.value / 38) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function ProductTable() {
  return (
    <table className="w-full text-[13px]">
      <thead>
        <tr className="border-b border-border text-xs text-muted-foreground">
          <th className="pb-2 text-left font-medium">Product</th>
          <th className="pb-2 text-right font-medium">Units</th>
          <th className="pb-2 text-right font-medium">Revenue</th>
        </tr>
      </thead>
      <tbody>
        {PRODUCTS.map(([name, units, revenue]) => (
          <tr key={name} className="border-b border-border last:border-0">
            <td className="py-2.5">{name}</td>
            <td className="py-2.5 text-right">{units}</td>
            <td className="py-2.5 text-right font-medium">{revenue}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function PreviewTile({
  title,
  className,
  children,
}: {
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-card",
        className,
      )}
    >
      <p className="mb-4 text-[13px] font-medium">{title}</p>
      {children}
    </div>
  );
}

const PREVIEW_NAV = [
  { icon: LayoutDashboard, label: "Overview" },
  { icon: Database, label: "Datasets" },
  { icon: BarChart3, label: "Analytics" },
  { icon: Activity, label: "Dashboards", active: true },
  { icon: FileText, label: "Reports" },
  { icon: ShieldAlert, label: "Alerts" },
];

const KPIS = [
  ["Revenue this month", "$88,240"],
  ["Orders", "1,765"],
  ["Average order value", "$49.99"],
] as const;

/** A complete sample dashboard inside the workspace frame. */
export function DashboardPreview() {
  return (
    <figure
      aria-label="Sample sales dashboard showing revenue, orders and regions"
      className="overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-lifted"
    >
      <div className="flex">
        <div
          aria-hidden="true"
          className="hidden w-48 shrink-0 bg-sidebar px-3 py-5 text-sidebar-foreground lg:block"
        >
          <div className="mb-5 flex items-center gap-2 px-2">
            <img src="/analivo-mark.svg" alt="" className="h-6 w-6" />
            <span className="text-sm font-semibold text-sidebar-accent-foreground">Analivo</span>
          </div>
          {PREVIEW_NAV.map(({ icon: Icon, label, active }) => (
            <div
              key={label}
              className={cn(
                "flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px]",
                active
                  ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/70",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
            </div>
          ))}
        </div>
        <div className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-lg font-semibold tracking-tight">Sales performance</p>
            <span className="rounded-md border border-border bg-card px-2 py-1 text-xs text-muted-foreground">
              Sample data
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {KPIS.map(([label, value], index) => (
              <div
                key={label}
                className={cn(
                  "rounded-lg border border-border bg-card p-4 shadow-card",
                  index > 0 && "hidden sm:block",
                )}
              >
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="mt-1 text-2xl font-semibold tracking-tight">{value}</p>
              </div>
            ))}
            <PreviewTile title="Revenue by month" className="sm:col-span-3 lg:col-span-2">
              <TrendChart />
            </PreviewTile>
            <PreviewTile title="Revenue by region" className="hidden lg:block">
              <RegionBars />
            </PreviewTile>
          </div>
        </div>
      </div>
    </figure>
  );
}
