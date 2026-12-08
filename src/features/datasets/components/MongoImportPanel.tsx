import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Lock, Search, XCircle } from "lucide-react";
import { useId, useState } from "react";

import { AppLink } from "@/components/common/AppLink";
import { ErrorState } from "@/components/common/states";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import * as connectorsApi from "@/features/datasets/api";
import { ApiError } from "@/lib/api/client";

/** Same limit as the server: collections per import request. */
const MAX_COLLECTIONS = 50;

function connectionError(error: unknown) {
  if (error instanceof ApiError) return error.errors?.[0]?.message ?? error.message;
  return "Could not connect. Check the connection string and try again.";
}

/**
 * Paste a MongoDB connection string, see everything it can read, and turn
 * any number of collections into datasets in one go.
 */
export function MongoImportPanel({ onBack, onDone }: { onBack: () => void; onDone: () => void }) {
  const queryClient = useQueryClient();
  const id = useId();
  const [uri, setUri] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [filter, setFilter] = useState("");
  // For users who may read collections but not list them.
  const [manual, setManual] = useState(false);
  const [manualDatabase, setManualDatabase] = useState("");
  const [manualCollections, setManualCollections] = useState("");

  const discover = useMutation({
    mutationFn: (database?: string) => connectorsApi.discoverNewMongo(uri.trim(), database),
    onSuccess: (source) => {
      setFilter("");
      // Everything is selected to begin with; untick what is not needed.
      setSelected(source.collections.slice(0, MAX_COLLECTIONS).map((c) => c.name));
    },
  });
  const importAll = useMutation({
    mutationFn: (body: { database: string; collections: string[] }) =>
      connectorsApi.importMongoCollections({ uri: uri.trim(), ...body }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["connectors"] }),
  });

  if (importAll.data) {
    const { created, failed } = importAll.data;
    return (
      <div className="space-y-4">
        <p role="status" className="text-sm">
          {created.length
            ? `${created.length} dataset${created.length === 1 ? " is" : "s are"} importing now. Each one is ready to use as soon as its first sync finishes.`
            : "No datasets were created."}
        </p>
        <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
          {failed.map((item) => (
            <li key={item.collection} className="flex gap-3 px-3 py-2.5">
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block truncate font-medium">{item.collection}</span>
                <span className="text-muted-foreground">{item.message}</span>
              </span>
            </li>
          ))}
          {created.map(({ connector }) => (
            <li key={connector._id} className="flex items-center gap-3 px-3 py-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              <span className="truncate font-medium">{connector.name}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="outline" onClick={onDone}>
            View datasets
          </Button>
          {created.length ? (
            <Button asChild>
              <AppLink to="/dashboards">Build a dashboard</AppLink>
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  const source = discover.data;
  const visible = (source?.collections ?? []).filter((c) =>
    c.name.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  const visibleNames = visible.map((c) => c.name);
  const allVisible = visible.length > 0 && visibleNames.every((name) => selected.includes(name));
  const typedCollections = manualCollections
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const choice = manual
    ? { database: manualDatabase.trim(), collections: typedCollections }
    : { database: source?.database ?? "", collections: selected };
  const tooMany = choice.collections.length > MAX_COLLECTIONS;
  const ready = Boolean(choice.database && choice.collections.length && !tooMany);
  const busy = discover.isPending || importAll.isPending;

  return (
    <div className="space-y-5">
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (uri.trim()) {
            setManual(false);
            discover.mutate(undefined);
          }
        }}
      >
        <Label htmlFor={`${id}-uri`}>Connection string</Label>
        <div className="flex gap-2">
          <Input
            id={`${id}-uri`}
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={uri}
            disabled={busy}
            onChange={(event) => {
              setUri(event.target.value);
              discover.reset();
            }}
            placeholder="mongodb+srv://user:password@cluster.example.net"
            autoFocus
          />
          <Button
            type="submit"
            variant={source ? "outline" : "default"}
            disabled={!uri.trim() || busy}
          >
            {discover.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {discover.isPending ? "Connecting…" : source ? "Reconnect" : "Connect"}
          </Button>
        </div>
        <p className="flex gap-1.5 text-xs leading-5 text-muted-foreground">
          <Lock className="mt-1 h-3 w-3 shrink-0" aria-hidden="true" />
          Use a read-only database user. The string is encrypted when you import, so datasets can
          sync again, and it is never shown.
        </p>
      </form>

      {discover.isError ? (
        <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <p className="text-sm text-destructive">{connectionError(discover.error)}</p>
          {!manual ? (
            <Button
              type="button"
              variant="link"
              className="h-auto p-0 text-xs"
              onClick={() => setManual(true)}
            >
              Enter the database and collection names yourself
            </Button>
          ) : null}
        </div>
      ) : null}

      {manual ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${id}-manual-db`}>Database</Label>
            <Input
              id={`${id}-manual-db`}
              value={manualDatabase}
              onChange={(event) => setManualDatabase(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-manual-collections`}>Collections</Label>
            <Input
              id={`${id}-manual-collections`}
              placeholder="orders, customers"
              value={manualCollections}
              onChange={(event) => setManualCollections(event.target.value)}
            />
          </div>
        </div>
      ) : source ? (
        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`${id}-db`}>Database</Label>
              <select
                id={`${id}-db`}
                className="h-9 w-full rounded-md border border-input bg-card px-2 text-sm"
                value={source.database ?? ""}
                disabled={busy}
                onChange={(event) => discover.mutate(event.target.value)}
              >
                {source.databases.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`${id}-filter`}>Find a collection</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id={`${id}-filter`}
                  className="pl-8"
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                />
              </div>
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <label className="flex items-center gap-3 border-b border-border bg-muted/50 px-3 py-2.5 text-sm font-medium">
              <Checkbox
                checked={allVisible}
                disabled={!visible.length}
                onCheckedChange={() =>
                  setSelected((current) =>
                    allVisible
                      ? current.filter((name) => !visibleNames.includes(name))
                      : [...new Set([...current, ...visibleNames])],
                  )
                }
              />
              {filter.trim() ? "All matching collections" : "All collections"}
              <span className="ml-auto font-normal text-muted-foreground">
                {selected.length} of {source.collections.length} selected
              </span>
            </label>
            <ul className="max-h-56 overflow-y-auto">
              {visible.map((collection) => (
                <li key={collection.name}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-accent/50">
                    <Checkbox
                      checked={selected.includes(collection.name)}
                      onCheckedChange={(checked) =>
                        setSelected((current) =>
                          checked
                            ? [...current, collection.name]
                            : current.filter((name) => name !== collection.name),
                        )
                      }
                    />
                    <span className="truncate">{collection.name}</span>
                    {collection.type === "view" ? (
                      <span className="text-xs text-muted-foreground">view</span>
                    ) : null}
                  </label>
                </li>
              ))}
              {!visible.length ? (
                <li className="px-3 py-6 text-center text-sm text-muted-foreground">
                  {source.collections.length
                    ? "No collection matches."
                    : "No collections are visible in this database."}
                </li>
              ) : null}
            </ul>
          </div>
        </div>
      ) : null}

      {tooMany ? (
        <p role="alert" className="text-sm text-destructive">
          Import up to {MAX_COLLECTIONS} collections at a time.
        </p>
      ) : null}
      {importAll.isError ? <ErrorState error={importAll.error} resource="Import" /> : null}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={busy}>
          Back
        </Button>
        {source || manual ? (
          <Button type="button" disabled={!ready || busy} onClick={() => importAll.mutate(choice)}>
            {importAll.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            {importAll.isPending
              ? "Importing…"
              : `Import ${choice.collections.length} collection${choice.collections.length === 1 ? "" : "s"}`}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
