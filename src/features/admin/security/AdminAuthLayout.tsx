import { Lock, Shield } from "lucide-react";
import type { ReactNode } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

/** Centered card layout shared by the public admin-portal auth pages. */
export function AdminAuthLayout({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-sidebar px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,color-mix(in_oklch,var(--color-sidebar-primary)_18%,transparent),transparent)]"
      />
      <div className="relative mb-8 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sidebar-primary/15 ring-1 ring-sidebar-primary/30">
          <Shield className="h-5 w-5 text-sidebar-primary" />
        </span>
        <div>
          <p className="font-display text-lg font-semibold leading-tight tracking-tight text-sidebar-accent-foreground">
            Admin Portal
          </p>
          <p className="text-xs text-sidebar-foreground/60">Analivo platform administration</p>
        </div>
      </div>
      <Card className="relative w-full max-w-md shadow-lifted">
        <CardHeader>
          <CardTitle className="text-xl">{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </CardHeader>
        <CardContent className="space-y-4">{children}</CardContent>
      </Card>
      <p className="relative mt-6 flex items-center gap-1.5 text-xs text-sidebar-foreground/55">
        <Lock className="h-3 w-3" aria-hidden="true" />
        Restricted access. Activity is logged and monitored.
      </p>
      {footer ? (
        <div className="relative mt-4 text-xs text-sidebar-foreground/60">{footer}</div>
      ) : null}
    </div>
  );
}
