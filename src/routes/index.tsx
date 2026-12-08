import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Check,
  Code2,
  KeyRound,
  Lightbulb,
  Menu,
  Ruler,
  Users,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Brand } from "@/components/common/Brand";
import {
  AskPreview,
  BuilderPreview,
  ImportPreview,
  MonitorPreview,
} from "@/components/common/FeaturePreviews";
import { DashboardPreview } from "@/components/common/ProductPreview";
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
  ["MongoDB", "Paste a connection URL and import many collections at once"],
  ["CSV", "Upload an export from any tool"],
  ["XLSX", "Upload an Excel workbook"],
  ["Webhooks", "Receive signed events from your own apps"],
] as const;

const TOUR = [
  {
    id: "features",
    title: "Bring in a whole database, not one table at a time",
    text: "Paste a MongoDB connection URL, tick the collections you need and import them together. Each one becomes a dataset with its columns already recognised.",
    points: [
      "Up to 50 collections in one import",
      "Sync again whenever the source changes",
      "Stored credentials are encrypted",
    ],
    preview: <ImportPreview />,
  },
  {
    id: "dashboards",
    title: "Build dashboards by choosing, not coding",
    text: "Pick a dataset and start from a suggested chart, or choose the columns yourself. The chart updates as you work, then you drag and resize it on the dashboard.",
    points: [
      "Bar, line, area, pie, KPI and table",
      "Live preview before you add a chart",
      "Publish when it is ready to share",
    ],
    preview: <BuilderPreview />,
  },
  {
    id: "questions",
    title: "AI-assisted questions, answered with a chart",
    text: "Type a question the way you would ask a colleague. Analivo answers from your datasets, and you can keep the chart on a dashboard. It is available when your administrator turns AI on.",
    points: ["Asking never changes your data", "Answers respect each person's data access"],
    preview: <AskPreview />,
  },
  {
    id: "monitoring",
    title: "Hear about a change without checking for it",
    text: "Set a threshold on the numbers that matter and get notified when one is crossed. Schedule reports so regular figures are ready when people need them.",
    points: ["Alerts in the app and by email", "Reports in CSV, XLSX or JSON"],
    preview: <MonitorPreview />,
  },
];

const WORKSPACE = [
  [BarChart3, "Explore", "Filter, group and total any dataset, then save the result as a chart."],
  [Ruler, "Shared metrics", "Define a metric once and approve it, so every team uses one version."],
  [Lightbulb, "Insights", "See notable changes in your metrics after your data syncs."],
  [Code2, "Embedding", "Place published dashboards and charts inside your own product."],
  [KeyRound, "API access", "Read workspace data from your own systems with scoped keys."],
  [Users, "Team workspace", "Invite members and share dashboards with the people who need them."],
] as const;

const CONTROLS = [
  ["Separate workspaces", "Every request is limited to its own workspace on the server."],
  ["Roles and permissions", "Decide who can view, build, publish and administer."],
  ["Row-level access", "Limit which rows of a dataset a person can see."],
  ["Two-step verification", "Protect accounts with an authenticator app and recovery codes."],
  ["Audit history", "Review who did what across supported workspace actions."],
] as const;

const QUESTIONS = [
  [
    "Do I need to know SQL?",
    "No. You choose datasets, columns and chart types from menus, and see the result as you go.",
  ],
  [
    "Which databases can I connect by URL?",
    "MongoDB today. For anything else, export a CSV or XLSX file, or send events to a webhook.",
  ],
  [
    "Does Analivo change my source data?",
    "No. Analivo reads from your source and works on its own imported copy. We recommend connecting with a read-only database user.",
  ],
  [
    "Is every feature on every plan?",
    "No. Features such as embedding, API access and row-level access depend on your plan. You can compare plans inside your workspace.",
  ],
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
              Product
            </a>
            <a href="#dashboards" className={navLink} onClick={() => setMenuOpen(false)}>
              Dashboards
            </a>
            <a href="#workspace" className={navLink} onClick={() => setMenuOpen(false)}>
              Capabilities
            </a>
            <a href="#security" className={navLink} onClick={() => setMenuOpen(false)}>
              Security
            </a>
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

        <section id="data-sources" className="scroll-mt-16 px-5 pt-20 lg:px-8 lg:pt-24">
          <div className="mx-auto max-w-6xl">
            <h2 className="text-lg font-semibold">Works with the data you have today</h2>
            <ul className="mt-6 grid gap-x-8 gap-y-6 border-t border-border pt-6 sm:grid-cols-2 lg:grid-cols-4">
              {SOURCES.map(([name, text]) => (
                <li key={name}>
                  <p className="text-lg font-semibold">{name}</p>
                  <p className="mt-1 text-[15px] leading-6 text-muted-foreground">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="mx-auto max-w-[calc(72rem+2.5rem)] space-y-24 px-5 py-24 lg:max-w-[calc(72rem+4rem)] lg:space-y-32 lg:px-8 lg:py-32">
          {TOUR.map((item, index) => (
            <section
              key={item.id}
              id={item.id}
              className="grid scroll-mt-24 items-center gap-10 lg:grid-cols-12 lg:gap-16"
            >
              <div className={`lg:col-span-5 ${index % 2 ? "lg:order-2" : ""}`}>
                <SectionTitle>{item.title}</SectionTitle>
                <p className="mt-5 text-base leading-7 text-muted-foreground sm:text-lg">
                  {item.text}
                </p>
                <ul className="mt-6 space-y-3">
                  {item.points.map((point) => (
                    <li key={point} className="flex gap-3 text-[15px] leading-6">
                      <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-primary" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="min-w-0 lg:col-span-7">{item.preview}</div>
            </section>
          ))}
        </div>

        <section
          id="workspace"
          className="scroll-mt-16 border-y border-border bg-background px-5 py-20 lg:px-8 lg:py-28"
        >
          <div className="mx-auto max-w-6xl">
            <SectionTitle>One workspace for the whole team's numbers</SectionTitle>
            <ul className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {WORKSPACE.map(([Icon, title, text]) => (
                <li key={title} className="flex gap-4">
                  <Icon aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <h3 className="text-lg font-semibold">{title}</h3>
                    <p className="mt-1.5 text-[15px] leading-6 text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="security" className="scroll-mt-16 px-5 py-20 lg:px-8 lg:py-28">
          <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
            <div>
              <SectionTitle>You decide who sees what</SectionTitle>
              <p className="mt-5 text-base leading-7 text-muted-foreground sm:text-lg">
                Access is checked on the server for every request, not just hidden in the menus.
              </p>
              <AppLink
                to="/security"
                className="mt-6 inline-flex items-center gap-2 font-medium text-primary hover:underline"
              >
                Read about security
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </AppLink>
            </div>
            <dl className="divide-y divide-border border-y border-border">
              {CONTROLS.map(([title, text]) => (
                <div key={title} className="grid gap-1 py-5 sm:grid-cols-[13rem_1fr] sm:gap-6">
                  <dt className="font-semibold">{title}</dt>
                  <dd className="text-[15px] leading-6 text-muted-foreground">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="border-t border-border px-5 py-20 lg:px-8 lg:py-28">
          <div className="mx-auto max-w-6xl">
            <SectionTitle>Before you start</SectionTitle>
            <div className="mt-10 grid gap-x-16 gap-y-10 md:grid-cols-2">
              {QUESTIONS.map(([question, answer]) => (
                <div key={question}>
                  <h3 className="text-lg font-semibold">{question}</h3>
                  <p className="mt-2 text-[15px] leading-7 text-muted-foreground">{answer}</p>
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
                Create a workspace, connect a source and add your first chart.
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
