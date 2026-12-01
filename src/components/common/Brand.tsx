import { AppLink } from "@/components/common/AppLink";
import { cn } from "@/lib/utils";

export function Brand({
  compact = false,
  tone = "default",
  suffix,
}: {
  compact?: boolean;
  /** "inverse" for dark surfaces such as the sidebar. */
  tone?: "default" | "inverse";
  /** Optional product-area label shown after the wordmark (e.g. "Admin"). */
  suffix?: string;
}) {
  return (
    <AppLink
      to="/"
      className="inline-flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <img src="/analivo-mark.svg" alt="" className={compact ? "h-7 w-7" : "h-8 w-8"} />
      <span
        className={cn(
          "font-display text-lg font-bold tracking-tight",
          tone === "inverse" ? "text-sidebar-accent-foreground" : "text-foreground",
        )}
      >
        Analivo
      </span>
      {suffix ? (
        <span className="rounded border border-sidebar-primary/40 bg-sidebar-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-primary">
          {suffix}
        </span>
      ) : null}
    </AppLink>
  );
}
