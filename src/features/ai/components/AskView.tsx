import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowUp,
  Code2,
  HelpCircle,
  Info,
  Loader2,
  MessageSquare,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";

import { AppLink } from "@/components/common/AppLink";
import { WidgetView } from "@/components/common/WidgetView";
import { EmptyState, ErrorState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import * as aiApi from "@/features/ai/api";
import type { AiAnswer, AiChartType } from "@/features/ai/api";
import { AskSetupDetails, askUnavailableText } from "@/features/ai/unavailable";
import { AddToDashboardButton } from "@/features/dashboards/components/AddToDashboardDialog";
import { useTenantSession } from "@/lib/auth/session";
import { Permissions, hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

// Generic starters: they only fill the box, the user edits before asking.
const EXAMPLES = [
  "How many orders did we get this month?",
  "Monthly revenue over the past year",
  "Top 5 cities by revenue",
  "This month vs last month by category",
];

export function AskView() {
  const { permissions } = useTenantSession();
  const canAsk = hasPermission(permissions, Permissions.ANALYTICS_VIEW);
  const canConsent = hasPermission(permissions, Permissions.SETTINGS_UPDATE);
  const queryClient = useQueryClient();
  const [question, setQuestion] = useState("");
  const [asked, setAsked] = useState("");
  const [rated, setRated] = useState(false);
  const [followUp, setFollowUp] = useState("");
  const statusQuery = useQuery({
    queryKey: ["ai", "status"],
    queryFn: aiApi.status,
    enabled: canAsk,
  });
  const askMutation = useMutation({
    mutationFn: ({ q, previousId }: { q: string; previousId?: string }) => aiApi.ask(q, previousId),
    onSuccess: () => setRated(false),
  });
  const consent = useMutation({
    mutationFn: () => aiApi.setConsent(true),
    onSuccess: () => {
      toast.success("AI processing allowed for this workspace");
      void queryClient.invalidateQueries({ queryKey: ["ai", "status"] });
    },
    onError: (err: Error) => toast.error(err.message || "Could not record consent"),
  });
  const rate = useMutation({
    mutationFn: ({ id, rating }: { id: string; rating: "up" | "down" }) =>
      aiApi.feedback(id, rating),
    onSuccess: () => setRated(true),
  });
  if (!canAsk) return <ErrorState error={{ statusCode: 403 }} resource="Ask" />;
  if (statusQuery.isLoading)
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-8 w-80 max-w-full" />
      </div>
    );
  if (statusQuery.isError)
    return (
      <ErrorState error={statusQuery.error} onRetry={() => statusQuery.refetch()} resource="Ask" />
    );
  const s = statusQuery.data;
  if (s && (s.reason === "AI_CONSENT_REQUIRED" || (!s.consent && !s.reason))) {
    return (
      <EmptyState
        icon={<Sparkles className="h-5 w-5" />}
        title="Consent required"
        description={
          canConsent
            ? "Ask sends dataset field names and your question (never row data or credentials) to the AI provider. Allow this once for the workspace to start asking questions."
            : "A workspace administrator must allow AI processing before questions can be asked."
        }
        action={
          canConsent ? (
            <Button onClick={() => consent.mutate()} disabled={consent.isPending}>
              Allow AI processing
            </Button>
          ) : undefined
        }
      />
    );
  }
  if (!s?.available) {
    return (
      <EmptyState
        icon={<MessageSquare className="h-5 w-5" />}
        title="Ask is not available"
        description={`${askUnavailableText(s)} You can answer the same questions with the query builder in Analytics.`}
        action={
          s?.reason === "FEATURE_NOT_AVAILABLE" ? (
            <Button asChild variant="outline">
              <AppLink to="/pricing">View plans</AppLink>
            </Button>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <Button asChild variant="outline">
                <AppLink to="/analytics">Open Analytics</AppLink>
              </Button>
              <AskSetupDetails status={s} />
            </div>
          )
        }
      />
    );
  }
  const answer = askMutation.data;
  const pending = askMutation.isPending;
  const ask = (q: string) => {
    setQuestion(q);
    setAsked(q);
    askMutation.mutate({ q });
  };
  const askFollowUp = (q: string) => {
    if (!answer) return;
    setFollowUp("");
    setAsked(q);
    askMutation.mutate({ q, previousId: answer.id });
  };
  const submit = () => {
    if (question.trim() && !pending) ask(question.trim());
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <form
        className="rounded-xl border border-border bg-card p-4 shadow-card transition-shadow focus-within:border-primary/50 focus-within:ring-4 focus-within:ring-primary/10"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label
          htmlFor="ai-question"
          className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground"
        >
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          Question
        </label>
        <Textarea
          id="ai-question"
          value={question}
          placeholder="Ask anything about your data, e.g. monthly revenue over the past year"
          className="min-h-[84px] resize-none border-0 p-0 text-base shadow-none focus-visible:ring-0"
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
          <p className="hidden text-xs text-muted-foreground sm:block">
            Enter to ask · Shift + Enter for a new line · Every answer shows its query
          </p>
          <Button type="submit" disabled={pending} className="ml-auto">
            {pending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            )}
            Ask
          </Button>
        </div>
      </form>

      {!answer && !pending && !askMutation.isError ? (
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Try a question</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <button
                key={example}
                type="button"
                onClick={() => setQuestion(example)}
                className="rounded-full border border-border bg-card px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {example}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {pending ? (
        <div
          role="status"
          className="rounded-xl border border-border bg-card p-5 shadow-card"
          aria-live="polite"
        >
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
            Analysing your data…
          </div>
          <Skeleton className="mt-4 h-4 w-2/3" />
          <Skeleton className="mt-4 h-56 w-full" />
        </div>
      ) : null}

      {askMutation.isError && !pending && (
        <ErrorState error={askMutation.error} resource="Answer" />
      )}

      {answer && !pending && (
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
          {asked ? (
            <div className="flex items-start gap-3 border-b border-border bg-muted/30 px-5 py-3">
              <MessageSquare
                className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-foreground">{asked}</p>
            </div>
          ) : null}
          <div className="p-5">
            <AnswerView
              answer={answer}
              onClarify={(o) => ask(`${question} (${o})`)}
              actions={
                answer.outcome === "answered" && answer.plan && answer.provenance?.datasetId
                  ? (chartType: AiChartType) => (
                      <AddToDashboardButton
                        query={answer.plan!}
                        datasetId={answer.provenance!.datasetId}
                        rows={answer.result?.rows ?? []}
                        defaultTitle={question.trim().slice(0, 120)}
                        defaultType={chartType}
                      />
                    )
                  : undefined
              }
            />
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-border bg-muted/20 px-5 py-3">
            {answer.outcome === "answered" && (
              <form
                className="flex min-w-[16rem] flex-1 gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (followUp.trim()) askFollowUp(followUp.trim());
                }}
              >
                <label htmlFor="ai-follow-up" className="sr-only">
                  Ask a follow-up
                </label>
                <input
                  id="ai-follow-up"
                  className="h-9 flex-1 rounded-md border border-input bg-card px-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  placeholder="Ask a follow-up, e.g. now split by city"
                  value={followUp}
                  onChange={(e) => setFollowUp(e.target.value)}
                />
                <Button type="submit" size="sm" variant="outline" disabled={pending}>
                  Ask follow-up
                </Button>
              </form>
            )}
            <div className="ml-auto flex items-center gap-2 text-sm text-muted-foreground">
              {rated ? (
                <span>Thanks for the feedback.</span>
              ) : (
                <>
                  <span className="hidden sm:inline">Was this right?</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => rate.mutate({ id: answer.id, rating: "up" })}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                    Helpful
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => rate.mutate({ id: answer.id, rating: "down" })}
                  >
                    <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                    Not right
                  </Button>
                </>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

const CHART_LABELS: Record<AiChartType, string> = {
  kpi: "Number",
  line: "Line",
  area: "Area",
  bar: "Bar",
  pie: "Pie",
  doughnut: "Doughnut",
  scatter: "Scatter",
  table: "Table",
};

export function AnswerView({
  answer,
  onClarify,
  actions,
}: {
  answer: AiAnswer;
  onClarify: (option: string) => void;
  /**
   * Extra controls next to the chart switcher (e.g. "Add to dashboard"); a
   * function receives the chart type currently shown.
   */
  actions?: ReactNode | ((chartType: AiChartType) => ReactNode);
}) {
  const recommended = answer.visualization?.type ?? "table";
  const [chosen, setChosen] = useState<{ id: string; type: AiChartType } | null>(null);
  const chartType = chosen?.id === answer.id ? chosen.type : recommended;
  if (answer.outcome === "clarify" && answer.clarify) {
    return (
      <div className="flex gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">{answer.clarify.question}</p>
          <div className="flex flex-wrap gap-2">
            {answer.clarify.options.map((o) => (
              <Button key={o} size="sm" variant="outline" onClick={() => onClarify(o)}>
                {o}
              </Button>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (answer.outcome !== "answered") {
    return (
      <div role="status" className="flex gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-warning/15 text-warning-foreground dark:text-warning">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="space-y-1.5">
          <p className="text-sm text-foreground">
            This question could not be answered ({answer.reason ?? "unknown"}).{" "}
            {answer.message ?? "Try rephrasing it or use the query builder."}
          </p>
          {answer.missing?.length ? (
            <p className="text-sm text-muted-foreground">Missing: {answer.missing.join(", ")}</p>
          ) : null}
        </div>
      </div>
    );
  }
  const options: AiChartType[] = answer.visualization?.alternatives?.length
    ? answer.visualization.alternatives
    : ["table"];
  return (
    <div className="space-y-4">
      {answer.assumptions?.length ? (
        <div className="flex gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <ul aria-label="Assumptions" className="space-y-0.5 text-sm text-foreground">
            {answer.assumptions.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="group"
          aria-label="Chart type"
          className="inline-flex flex-wrap gap-0.5 rounded-lg border border-border bg-muted/40 p-0.5"
        >
          {options.map((t) => (
            <Button
              key={t}
              size="sm"
              variant="ghost"
              aria-pressed={t === chartType}
              className={cn(
                "h-7 px-2.5 text-xs",
                t === chartType && "bg-card text-foreground shadow-card hover:bg-card",
              )}
              onClick={() => setChosen({ id: answer.id, type: t })}
            >
              {CHART_LABELS[t]}
              {t === recommended ? " (recommended)" : ""}
            </Button>
          ))}
        </div>
        {actions ? (
          <div className="ml-auto flex gap-2">
            {typeof actions === "function" ? actions(chartType) : actions}
          </div>
        ) : null}
      </div>
      <WidgetView
        type={chartType}
        height={320}
        result={{
          rows: answer.result?.rows ?? [],
          columns: answer.result?.columns ?? [],
          ...(answer.provenance ? { total: answer.provenance.total } : {}),
          ...(answer.provenance?.timezone ? { timezone: answer.provenance.timezone } : {}),
        }}
      />
      <details className="group rounded-lg border border-border">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-medium text-muted-foreground hover:text-foreground">
          <Code2 className="h-4 w-4" aria-hidden="true" />
          How this was calculated
        </summary>
        <div className="space-y-2 border-t border-border px-3 py-3">
          <p className="text-xs text-muted-foreground">
            Dataset {answer.provenance?.datasetName ?? answer.provenance?.datasetId} ·{" "}
            {answer.provenance?.rowCount} of {answer.provenance?.total} rows · time zone{" "}
            {answer.provenance?.timezone}
          </p>
          {answer.scope?.truncated ? (
            <p className="text-xs text-muted-foreground">
              Searched the {answer.scope.offered} most relevant of {answer.scope.available}{" "}
              datasets.
            </p>
          ) : null}
          {answer.checks?.includes("truncated") ? (
            <p className="text-xs text-muted-foreground">
              Only the first {answer.provenance?.rowCount} rows are shown.
            </p>
          ) : null}
          <pre className="max-h-72 overflow-auto rounded-md bg-muted/60 p-3 font-mono text-xs">
            {JSON.stringify(answer.plan, null, 2)}
          </pre>
        </div>
      </details>
    </div>
  );
}
