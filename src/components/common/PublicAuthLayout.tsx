import type { ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Brand } from "@/components/common/Brand";
import { PreviewTile, RegionBars, TrendChart } from "@/components/common/ProductPreview";
import { cn } from "@/lib/utils";

/** Form on the left, product panel on the right (large screens only). */
export function PublicAuthLayout({
  children,
  contentClassName,
}: {
  children: ReactNode;
  contentClassName?: string;
}) {
  return (
    <div className="grid min-h-screen bg-card lg:grid-cols-[1.1fr_1fr]">
      <div className="flex min-w-0 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between px-5 sm:px-8">
          <Brand />
          <nav className="flex items-center gap-5 text-sm" aria-label="Account navigation">
            <AppLink to="/login" className="text-muted-foreground hover:text-foreground">
              Sign in
            </AppLink>
            <AppLink to="/register" className="font-medium text-primary hover:underline">
              Create workspace
            </AppLink>
          </nav>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div
            className={cn(
              // Cards sit flat on the form column.
              "w-full [&>div]:border-0 [&>div]:bg-transparent [&>div]:shadow-none",
              contentClassName,
              "max-w-lg",
            )}
          >
            {children}
          </div>
        </main>
        <footer className="flex flex-wrap gap-x-5 gap-y-2 px-5 py-5 text-xs text-muted-foreground sm:px-8">
          <span>© {new Date().getFullYear()} Analivo</span>
          <AppLink to="/privacy" className="hover:text-foreground">
            Privacy
          </AppLink>
          <AppLink to="/terms" className="hover:text-foreground">
            Terms
          </AppLink>
          <AppLink to="/security" className="hover:text-foreground">
            Security
          </AppLink>
        </footer>
      </div>
      <aside
        aria-label="About Analivo"
        className="sticky top-0 hidden h-screen flex-col justify-center overflow-hidden bg-sidebar px-12 text-sidebar-foreground lg:flex xl:px-16"
      >
        <p className="max-w-md text-balance text-3xl font-semibold leading-tight tracking-[-0.03em] text-sidebar-accent-foreground">
          Dashboards from the data you already have
        </p>
        <p className="mt-3 max-w-md leading-7 text-sidebar-foreground/75">
          Connect a source, build the charts you need, and share them with your team.
        </p>
        <div aria-hidden="true" className="mt-10 max-w-xl space-y-3">
          <PreviewTile title="Revenue by month (sample data)">
            <TrendChart />
          </PreviewTile>
          <PreviewTile
            title="Revenue by region (sample data)"
            className="[@media(max-height:800px)]:hidden"
          >
            <RegionBars />
          </PreviewTile>
        </div>
      </aside>
    </div>
  );
}
