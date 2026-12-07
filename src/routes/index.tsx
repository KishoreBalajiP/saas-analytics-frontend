import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Brand } from "@/components/common/Brand";
import {
  DashboardPreview,
  PreviewTile,
  ProductTable,
  RegionBars,
  TrendChart,
} from "@/components/common/ProductPreview";
import { PublicFooter } from "@/components/common/PublicFooter";
import { Button } from "@/components/ui/button";
import { TenantSessionProvider, useTenantSession } from "@/lib/auth/session";

const DESCRIPTION =
  "Analivo connects your spreadsheets, databases and app events, then turns them into dashboards, reports and alerts your whole team can use.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Analivo - Dashboards from the data you already have" },
      { name: "description", content: DESCRIPTION },
    ],
  }),
  component: HomePage,
});

// Only connectors with an end-to-end workflow.
const SOURCES = [
  ["CSV", "Upload a file"],
  ["XLSX", "Upload a workbook"],
  ["MongoDB", "Sync a collection"],
  ["Webhooks", "Receive signed events"],
] as const;

const STEPS = [
  ["Connect", "Upload a file, sync MongoDB, or send events to a webhook."],
  ["Explore", "Filter, group and total your data without writing code."],
  ["Build", "Save the results as charts and arrange them on a dashboard."],
  ["Share", "Give teammates access, schedule a report, or embed a dashboard."],
] as const;

const BEYOND = [
  [
    "AI-assisted questions",
    "Type a question in plain language and get a chart you can add to a dashboard. Your administrator decides whether AI is on.",
  ],
  ["Scheduled reports", "Export results, or have them run on the schedule you choose."],
  ["Alerts", "Set a threshold on a metric and get notified when it is crossed."],
] as const;

export function HomePage() {
  return (
    <TenantSessionProvider>
      <PublicHome />
    </TenantSessionProvider>
  );
}

function PublicHome() {
  const { status } = useTenantSession();
  const [menuOpen, setMenuOpen] = useState(false);
  const signedIn = status === "authenticated";
  const primaryPath = signedIn ? "/dashboard" : "/register";
  const primaryLabel = signedIn ? "Open dashboard" : "Get started";
  const navLink =
    "text-sm text-sidebar-foreground/80 transition-colors hover:text-sidebar-accent-foreground";

  return (
    <div className="min-h-screen overflow-x-clip bg-card text-foreground">
      <header className="sticky top-0 z-40 border-b border-sidebar-border bg-sidebar px-5 text-sidebar-foreground lg:px-8">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between">
          <Brand tone="inverse" />
          <button
            type="button"
            className="rounded-md p-2 hover:bg-sidebar-accent md:hidden"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <nav
            className={`${menuOpen ? "absolute inset-x-0 top-16 flex" : "hidden"} flex-col gap-5 border-b border-sidebar-border bg-sidebar p-5 md:static md:flex md:flex-row md:items-center md:gap-7 md:border-0 md:p-0`}
            aria-label="Primary navigation"
          >
            <a href="#features" className={navLink} onClick={() => setMenuOpen(false)}>
              How it works
            </a>
            <a href="#dashboards" className={navLink} onClick={() => setMenuOpen(false)}>
              Dashboards
            </a>
            <AppLink to="/security" className={navLink}>
              Security
            </AppLink>
            {signedIn ? null : (
              <AppLink to="/login" className={navLink}>
                Sign in
              </AppLink>
            )}
            <Button asChild size="sm">
              <AppLink to={primaryPath}>{primaryLabel}</AppLink>
            </Button>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative bg-sidebar px-5 pt-16 text-sidebar-foreground sm:pt-20 lg:px-8">
          {/* The preview straddles the dark hero and the page below it. */}
          <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-card" />
          <div className="relative mx-auto max-w-6xl">
            <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-16">
              <h1 className="text-balance text-4xl font-semibold leading-[1.08] tracking-[-0.035em] text-sidebar-accent-foreground sm:text-5xl lg:text-6xl">
                Dashboards from the data you already have
              </h1>
              <div>
                <p className="text-base leading-7 text-sidebar-foreground/80 sm:text-lg">
                  {DESCRIPTION}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button asChild size="lg">
                    <AppLink to={primaryPath}>
                      {primaryLabel}
                      <ArrowRight className="h-4 w-4" />
                    </AppLink>
                  </Button>
                  {signedIn ? null : (
                    <Button
                      asChild
                      size="lg"
                      variant="ghost"
                      className="border border-sidebar-foreground/25 text-sidebar-accent-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                    >
                      <AppLink to="/login">Sign in</AppLink>
                    </Button>
                  )}
                </div>
              </div>
            </div>
            <div className="mt-12 sm:mt-16">
              <DashboardPreview />
            </div>
          </div>
        </section>

        <section id="features" className="scroll-mt-16 px-5 py-20 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-6xl">
            <SectionTitle>From raw data to a shared dashboard in four steps</SectionTitle>
            <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map(([title, text], index) => (
                <li key={title} className="border-t-2 border-primary pt-5">
                  <h3 className="text-lg font-semibold">
                    <span className="mr-2 text-primary">{index + 1}</span>
                    {title}
                  </h3>
                  <p className="mt-2 text-[15px] leading-6 text-muted-foreground">{text}</p>
                </li>
              ))}
            </ol>
            <div
              id="data-sources"
              className="mt-16 grid scroll-mt-24 overflow-hidden rounded-xl border border-border bg-background lg:grid-cols-[1.1fr_3fr]"
            >
              <h3 className="border-b border-border p-6 text-base font-semibold lg:border-b-0 lg:border-r">
                Data sources you can connect
              </h3>
              <ul className="grid grid-cols-2 gap-6 p-6 sm:grid-cols-4">
                {SOURCES.map(([name, text]) => (
                  <li key={name}>
                    <p className="font-semibold">{name}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section
          id="dashboards"
          className="scroll-mt-16 border-y border-border bg-background px-5 py-20 lg:px-8 lg:py-28"
        >
          <div className="mx-auto max-w-6xl">
            <SectionTitle>What a dashboard shows you</SectionTitle>
            <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              Each tile answers one question. Put them side by side and everyone works from the same
              numbers. The figures below are sample data.
            </p>
            <div className="mt-12 grid gap-x-6 gap-y-10 lg:grid-cols-5">
              <Explained
                className="lg:col-span-3"
                title="How is it changing?"
                text="Line and area charts show a trend over time."
              >
                <PreviewTile title="Revenue by month" className="h-full p-5">
                  <TrendChart />
                </PreviewTile>
              </Explained>
              <Explained
                className="lg:col-span-2"
                title="Where does it come from?"
                text="Bar and pie charts split a total by any field."
              >
                <PreviewTile title="Revenue by region" className="h-full p-5">
                  <RegionBars />
                </PreviewTile>
              </Explained>
              <Explained
                className="lg:col-span-2"
                title="Where do we stand?"
                text="KPI tiles put one key number in plain sight."
              >
                <PreviewTile title="Revenue this month" className="flex h-full flex-col p-5">
                  <p className="my-auto py-6 text-5xl font-semibold tracking-[-0.035em]">$88,240</p>
                </PreviewTile>
              </Explained>
              <Explained
                className="lg:col-span-3"
                title="What is behind the number?"
                text="Tables list the rows, so you can check the detail."
              >
                <PreviewTile title="Top products this month" className="h-full p-5">
                  <ProductTable />
                </PreviewTile>
              </Explained>
            </div>
          </div>
        </section>

        <section className="px-5 py-20 lg:px-8 lg:py-28">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
            <SectionTitle>More ways to get an answer</SectionTitle>
            <div className="divide-y divide-border border-y border-border">
              {BEYOND.map(([title, text]) => (
                <div key={title} className="grid gap-1 py-6 sm:grid-cols-[13rem_1fr] sm:gap-6">
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-[15px] leading-6 text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-sidebar px-5 py-16 text-sidebar-foreground lg:px-8">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight text-sidebar-accent-foreground">
                Build your first dashboard
              </h2>
              <p className="mt-3 max-w-xl leading-7 text-sidebar-foreground/80">
                Each workspace's data is kept separate, and roles decide who can see or change it.{" "}
                <AppLink
                  to="/security"
                  className="text-sidebar-accent-foreground underline underline-offset-4"
                >
                  Read about security
                </AppLink>
              </p>
            </div>
            <Button asChild size="lg">
              <AppLink to={primaryPath}>
                {primaryLabel}
                <ArrowRight className="h-4 w-4" />
              </AppLink>
            </Button>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="max-w-2xl text-balance text-3xl font-semibold leading-tight tracking-[-0.03em] sm:text-4xl">
      {children}
    </h2>
  );
}

function Explained({
  title,
  text,
  className,
  children,
}: {
  title: string;
  text: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex min-w-0 flex-col ${className ?? ""}`}>
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mb-4 mt-1 text-[15px] leading-6 text-muted-foreground">{text}</p>
      <div className="flex-1">{children}</div>
    </div>
  );
}
