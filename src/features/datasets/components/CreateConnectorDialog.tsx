import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle, Database, FileSpreadsheet, Webhook } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import * as connectorsApi from "@/features/datasets/api";
import { MongoImportPanel } from "@/features/datasets/components/MongoImportPanel";
import { WebhookSigningInstructions } from "@/features/datasets/components/WebhookSigningInstructions";
import type { ConnectorType, ConnectorTypeInfo } from "@/lib/api/types";
import { toastError } from "@/lib/api/quota";
import { cn } from "@/lib/utils";

const TYPE_ICONS: Record<ConnectorType, React.ComponentType<{ className?: string }>> = {
  csv: FileSpreadsheet,
  xlsx: FileSpreadsheet,
  mongodb: Database,
  webhook: Webhook,
};

/** Plain-language names; the API's own text is the fallback for new types. */
const TYPE_COPY: Partial<Record<ConnectorType, { name: string; description: string }>> = {
  mongodb: {
    name: "MongoDB",
    description: "Paste a connection URL and import as many collections as you need.",
  },
  csv: { name: "CSV file", description: "Create a dataset and fill it from CSV files." },
  xlsx: { name: "Excel file (XLSX)", description: "Create a dataset and fill it from workbooks." },
  webhook: { name: "Webhook", description: "Receive signed events from your own apps." },
};
const TYPE_ORDER: ConnectorType[] = ["mongodb", "csv", "xlsx", "webhook"];

type Step = "type" | "config";

interface CreateConnectorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

export function CreateConnectorDialog({
  open,
  onOpenChange,
  onCreated,
}: CreateConnectorDialogProps) {
  const { data: types, isLoading: typesLoading } = useQuery({
    queryKey: ["connectors", "types"],
    queryFn: connectorsApi.listTypes,
  });

  const [step, setStep] = useState<Step>("type");
  const [selectedType, setSelectedType] = useState<ConnectorType | "">("");
  const [name, setName] = useState("");

  // CSV config
  const [delimiter, setDelimiter] = useState(",");
  const [csvHasHeader, setCsvHasHeader] = useState(true);

  // XLSX config
  const [xlsxHasHeader, setXlsxHasHeader] = useState(true);
  const [sheet, setSheet] = useState("");

  // Webhook config
  const [signingSecret, setSigningSecret] = useState("");
  const [toleranceSeconds, setToleranceSeconds] = useState("300");

  // Webhook result
  const [webhookToken, setWebhookToken] = useState<string | null>(null);
  const [webhookTolerance, setWebhookTolerance] = useState<number | undefined>(undefined);

  const queryClient = useQueryClient();

  useEffect(() => {
    if (!open) {
      setStep("type");
      setSelectedType("");
      setName("");
      setDelimiter(",");
      setCsvHasHeader(true);
      setXlsxHasHeader(true);
      setSheet("");
      setSigningSecret("");
      setToleranceSeconds("300");
      setWebhookToken(null);
      setWebhookTolerance(undefined);
    }
  }, [open]);

  const createMutation = useMutation({
    mutationFn: () => {
      let config: Record<string, unknown>;
      switch (selectedType) {
        case "csv":
          config = { delimiter: delimiter || ",", hasHeader: csvHasHeader };
          break;
        case "xlsx":
          config = { hasHeader: xlsxHasHeader, ...(sheet ? { sheet } : {}) };
          break;
        case "webhook":
          // New webhooks always use timestamp-bound (v2) signatures, so the
          // timestamp header is always required.
          config = {
            signingSecret,
            toleranceSeconds: Math.min(Math.max(Number(toleranceSeconds) || 300, 1), 3600),
          };
          break;
        default:
          throw new Error(`Unsupported type: ${selectedType}`);
      }
      return connectorsApi.create({ type: selectedType as ConnectorType, name, config });
    },
    onSuccess: (connector) => {
      toast.success("Connector created");
      queryClient.invalidateQueries({ queryKey: ["connectors"] });
      if (connector.type === "webhook" && connector.webhookToken) {
        setWebhookToken(connector.webhookToken);
        setWebhookTolerance(connector.webhookToleranceSeconds);
        return;
      }
      onCreated();
      onOpenChange(false);
    },
    onError: (error) => toastError(error, "Failed to create connector"),
  });

  function validate(): boolean {
    if (!name.trim()) return false;
    if (selectedType === "webhook" && signingSecret.length < 16) return false;
    return true;
  }

  function handleSubmit() {
    if (!validate()) return;
    createMutation.mutate();
  }

  const nameId = useId();
  const typeId = useId();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {step === "type"
              ? "Connect a data source"
              : selectedType === "mongodb"
                ? "Connect MongoDB"
                : `Set up ${(selectedType && TYPE_COPY[selectedType]?.name) || "source"}`}
          </DialogTitle>
          <DialogDescription>
            {step === "type"
              ? "Choose where your data lives."
              : selectedType === "mongodb"
                ? "Paste a connection string, then choose the collections to import. Each becomes a dataset."
                : "Fill in the details for this source."}
          </DialogDescription>
        </DialogHeader>

        {step === "type" && !typesLoading && (
          <RadioGroup
            value={selectedType}
            onValueChange={(value) => setSelectedType(value as ConnectorType)}
            className="space-y-2"
            aria-label="Connector type"
          >
            {[...(types ?? [])]
              .sort((a, b) => TYPE_ORDER.indexOf(a.type) - TYPE_ORDER.indexOf(b.type))
              .map((t) => {
                const Icon = TYPE_ICONS[t.type];
                return (
                  <label
                    key={t.type}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-accent/50",
                      selectedType === t.type && "border-primary bg-primary/5",
                    )}
                  >
                    <RadioGroupItem value={t.type} id={`${typeId}-${t.type}`} className="mt-0.5" />
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">
                          {TYPE_COPY[t.type]?.name ?? t.displayName}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {TYPE_COPY[t.type]?.description ?? t.description}
                      </p>
                    </div>
                  </label>
                );
              })}
          </RadioGroup>
        )}

        {step === "type" && typesLoading && (
          <div className="space-y-2" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-muted" />
            ))}
          </div>
        )}

        {step === "config" && webhookToken && (
          <div className="max-h-[70vh] space-y-4 overflow-y-auto">
            <div className="rounded-lg border border-success/30 bg-success/5 p-4">
              <div className="flex items-center gap-2 text-success">
                <CheckCircle className="h-4 w-4" />
                <span className="text-sm font-medium">Webhook created successfully</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Send signed JSON deliveries to the endpoint below. You can find these instructions
                again on the connector&apos;s Webhook tab.
              </p>
            </div>
            <WebhookSigningInstructions
              webhookToken={webhookToken}
              signatureVersion={2}
              toleranceSeconds={webhookTolerance}
            />
            <Button onClick={onCreated} className="w-full">
              Go to connectors
            </Button>
          </div>
        )}

        {step === "config" && selectedType === "mongodb" && (
          <MongoImportPanel
            onBack={() => setStep("type")}
            onDone={() => {
              onCreated();
              onOpenChange(false);
            }}
          />
        )}

        {step === "config" && selectedType !== "mongodb" && !webhookToken && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor={nameId}>Name</Label>
              <Input
                id={nameId}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sales Q3 data"
                autoFocus
              />
            </div>

            {(selectedType === "csv" || selectedType === "xlsx") && (
              <p className="rounded-md border border-dashed p-2 text-xs text-muted-foreground">
                Tip: <strong>Upload file</strong> on the Datasets page names, previews and imports a
                file in one step. This option creates an empty dataset you fill from its Sync tab.
              </p>
            )}

            {selectedType === "csv" && (
              <>
                <div className="space-y-2">
                  <Label>Delimiter</Label>
                  <Input
                    value={delimiter}
                    onChange={(e) => setDelimiter(e.target.value)}
                    placeholder=","
                    maxLength={1}
                    className="w-16"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Has header row</Label>
                  <Switch checked={csvHasHeader} onCheckedChange={setCsvHasHeader} />
                </div>
              </>
            )}

            {selectedType === "xlsx" && (
              <>
                <div className="flex items-center justify-between">
                  <Label>Has header row</Label>
                  <Switch checked={xlsxHasHeader} onCheckedChange={setXlsxHasHeader} />
                </div>
                <div className="space-y-2">
                  <Label>Sheet name (optional)</Label>
                  <Input
                    value={sheet}
                    onChange={(e) => setSheet(e.target.value)}
                    placeholder="Leave blank for first sheet"
                  />
                </div>
              </>
            )}

            {selectedType === "webhook" && (
              <>
                <div className="space-y-2">
                  <Label>Signing Secret</Label>
                  <Input
                    type="password"
                    value={signingSecret}
                    onChange={(e) => setSigningSecret(e.target.value)}
                    placeholder="At least 16 characters"
                    autoComplete="off"
                  />
                  {signingSecret.length > 0 && signingSecret.length < 16 && (
                    <p className="text-xs text-destructive">
                      Secret must be at least 16 characters
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    <AlertCircle className="mr-1 inline h-3 w-3" />
                    The secret is never stored client-side or displayed after creation.
                  </p>
                </div>
                <div className="space-y-2">
                  <Label>Timestamp tolerance (seconds)</Label>
                  <Input
                    type="number"
                    value={toleranceSeconds}
                    onChange={(e) => setToleranceSeconds(e.target.value)}
                    className="w-32"
                    min={1}
                    max={3600}
                  />
                  <p className="text-xs text-muted-foreground">
                    Every delivery must carry an <code>X-Saas-Timestamp</code> header and a{" "}
                    <code>v2=</code> signature over <code>{"<timestamp>.<body>"}</code>. Older
                    deliveries are rejected.
                  </p>
                </div>
              </>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setStep("type")}
                disabled={createMutation.isPending}
              >
                Back
              </Button>
              <Button onClick={handleSubmit} disabled={!validate() || createMutation.isPending}>
                {createMutation.isPending ? "Creating…" : "Create connector"}
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === "type" && !webhookToken && (
          <DialogFooter>
            <Button onClick={() => setStep("config")} disabled={!selectedType}>
              Next
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
