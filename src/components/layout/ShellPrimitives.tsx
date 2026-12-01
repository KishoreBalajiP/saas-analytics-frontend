import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { AppLink } from "@/components/common/AppLink";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/*
 * Shared building blocks for the tenant and admin shells, so both portals
 * look and behave the same: grouped sidebar navigation, avatar menu trigger,
 * and a consistent loading state.
 */

export interface ShellNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  description?: string;
  badge?: ReactNode;
}

export interface ShellNavGroup {
  label: string;
  items: ShellNavItem[];
}

export function isActivePath(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(`${to}/`);
}

export function SidebarNav({
  groups,
  pathname,
  label,
  onNavigate,
}: {
  groups: ShellNavGroup[];
  pathname: string;
  label: string;
  onNavigate?: () => void;
}) {
  // Highlight only the most specific match (e.g. /settings/members, not /settings).
  const activeTo = groups
    .flatMap((group) => group.items.map((item) => item.to))
    .filter((to) => isActivePath(pathname, to))
    .sort((a, b) => b.length - a.length)[0];
  return (
    <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sidebar-scroll" aria-label={label}>
      {groups
        .filter((group) => group.items.length > 0)
        .map((group) => (
          <div key={group.label} className="mb-5 last:mb-0">
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-sidebar-foreground/45">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.to === activeTo;
                return (
                  <li key={item.to}>
                    <AppLink
                      to={item.to}
                      onClick={onNavigate}
                      title={item.description}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group relative flex h-9 min-w-0 items-center gap-3 rounded-md px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
                        active
                          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
                          : "text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground",
                      )}
                    >
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-sidebar-primary"
                        />
                      ) : null}
                      <item.icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          active
                            ? "text-sidebar-primary"
                            : "text-sidebar-foreground/55 group-hover:text-sidebar-accent-foreground",
                        )}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.badge}
                    </AppLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
    </nav>
  );
}

export function initialsOf(value?: string | null | undefined) {
  if (!value) return "?";
  const name = value.split("@")[0] ?? value;
  const parts = name.split(/[._\-\s]+/).filter(Boolean);
  const letters = parts.length >= 2 ? `${parts[0]![0]}${parts[1]![0]}` : name.slice(0, 2);
  return letters.toUpperCase();
}

export function Avatar({
  label,
  className,
}: {
  label?: string | null | undefined;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary ring-1 ring-primary/25",
        className,
      )}
    >
      {initialsOf(label)}
    </span>
  );
}

export function ShellLoading({ label = "Loading workspace" }: { label?: string }) {
  return (
    <div className="flex h-dvh bg-background">
      <div className="hidden w-64 shrink-0 bg-sidebar lg:block" />
      <div className="flex-1">
        <div className="h-16 border-b border-border bg-card" />
        <div className="mx-auto max-w-7xl space-y-4 p-8">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
          <div className="grid gap-4 pt-4 sm:grid-cols-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
      <p className="sr-only" role="status">
        {label}
      </p>
    </div>
  );
}

/** Sidebar overlay for small screens; clicking it closes the drawer. */
export function MobileScrim({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-30 bg-foreground/40 backdrop-blur-[1px] lg:hidden"
      onClick={onClose}
    />
  );
}
