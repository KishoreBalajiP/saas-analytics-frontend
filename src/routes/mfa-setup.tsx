import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { Brand } from "@/components/common/Brand";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MfaEnrollment } from "@/features/admin/security/MfaEnrollment";
import { tenantEnrollmentApi } from "@/features/auth/api/tenantSecurity";
import { TenantSessionProvider, useTenantSession } from "@/lib/auth/session";

// mfa-tenant: enrolment page for a session restricted to MFA enrolment.
export const Route = createFileRoute("/mfa-setup")({
  head: () => ({ meta: [{ title: "Set up MFA - Analivo" }] }),
  component: () => (
    <TenantSessionProvider>
      <TenantMfaSetup />
    </TenantSessionProvider>
  ),
});

function TenantMfaSetup() {
  const navigate = useNavigate();
  const { refetch } = useTenantSession();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-[radial-gradient(ellipse_60%_40%_at_50%_0%,color-mix(in_oklch,var(--color-primary)_9%,transparent),transparent)] px-4 py-12">
      <Brand />
      <Card className="w-full max-w-md border-border/80 shadow-lifted">
        <CardHeader>
          <CardTitle className="text-2xl">Set up multi-factor authentication</CardTitle>
          <CardDescription>
            Your workspace requires an authenticator app. Scan the code, then enter the 6-digit code
            it shows to finish signing in.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <MfaEnrollment
            api={tenantEnrollmentApi}
            onComplete={async () => {
              await refetch();
              toast.success("Multi-factor authentication is on");
              void navigate({ to: "/dashboard" });
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
