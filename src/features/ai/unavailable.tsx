import type { AiStatus } from "@/features/ai/api";

/** Reasons only the person running the server can fix. */
const SETUP_REASONS = new Set([
  "AI_NOT_CONFIGURED",
  "AI_PROVIDER_UNSUPPORTED",
  "AI_API_KEY_MISSING",
  "AI_MODEL_INVALID",
]);

const needsServerSetup = (status?: AiStatus) => SETUP_REASONS.has(status?.reason ?? "");

/** Why Ask cannot be used, in words any workspace member understands. */
export function askUnavailableText(status?: AiStatus) {
  if (needsServerSetup(status))
    return "The AI service has not been connected on this server yet. Your data and dashboards are not affected.";
  return status?.action ?? "Natural-language questions are off for this workspace.";
}

/** The exact server setting to change, folded away from everyone else. */
export function AskSetupDetails({ status }: { status?: AiStatus | undefined }) {
  if (!needsServerSetup(status) || !status?.action) return null;
  return (
    <details className="text-left text-xs text-muted-foreground">
      <summary className="cursor-pointer font-medium hover:text-foreground">
        Details for the server administrator
      </summary>
      <p className="mt-2 max-w-md rounded-md bg-muted p-3 leading-5">
        {status.action} Restart the server afterwards.
      </p>
    </details>
  );
}
