import { Check } from "lucide-react";
import type { ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Brand } from "@/components/common/Brand";
import { PreviewTile, TrendChart } from "@/components/common/ProductPreview";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const POINTS = [
  "Import spreadsheets or a whole MongoDB database",
  "Build charts visually, with a live preview",
  "Share with your team and control who sees what",
];

/** Form on the left, product panel on the right (large screens only). */
export function PublicAuthLayout({
  children,
  contentClassName,
  alternate = "login",
}: {
  children: ReactNode;
  contentClassName?: string;
  /** The other account page offered in the header. */
  alternate?: "login" | "register";
}) {
  return (
    <div className="grid min-h-screen bg-card lg:grid-cols-[1.15fr_1fr]">
      <div className="flex min-w-0 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between px-5 sm:px-8">
          <Brand />
          <nav className="flex items-center gap-3 text-sm" aria-label="Account navigation">
            <span className="hidden text-muted-foreground sm:inline">
              {alternate === "register" ? "New to Analivo?" : "Already have a workspace?"}
            </span>
            <Button asChild variant="outline" size="sm">
              <AppLink to={`/${alternate}`}>
                {alternate === "register" ? "Create workspace" : "Sign in"}
              </AppLink>
            </Button>
          </nav>
        </header>
        <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div
            className={cn(
              // Cards sit flat on the form column.
              "w-full [&>div]:border-0 [&>div]:bg-transparent [&>div]:shadow-none",
              contentClassName,
              "max-w-md",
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
        <ul className="mt-6 space-y-3">
          {POINTS.map((point) => (
            <li key={point} className="flex gap-3 leading-6 text-sidebar-foreground/85">
              <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-sidebar-primary" />
              {point}
            </li>
          ))}
        </ul>
        <div aria-hidden="true" className="mt-10 max-w-xl [@media(max-height:640px)]:hidden">
          <PreviewTile title="Revenue by month (sample data)" className="p-5">
            <p className="-mt-2 mb-5 text-3xl font-semibold tracking-tight">$88,240</p>
            <TrendChart />
          </PreviewTile>
        </div>
      </aside>
    </div>
  );
}
