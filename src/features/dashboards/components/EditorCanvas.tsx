import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GripVertical, MoreHorizontal, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { WidgetView } from "@/components/common/WidgetView";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import * as dashboardsApi from "@/features/dashboards/api";
import {
  WIDTH_OPTIONS,
  changedPositions,
  columnSpanClass,
  moveWidget,
  orderWidgets,
  placeWidget,
  resizeWidget,
  type WidgetPosition,
} from "@/features/dashboards/layout";
import type { Widget } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type WidgetPage = Awaited<ReturnType<typeof dashboardsApi.listWidgets>>;

/**
 * The dashboard as viewers will see it, with live data. Drag a widget by its
 * handle to move it, or use its menu (also by keyboard) to move, resize,
 * edit or delete it. Layout changes show at once and save in the background.
 */
export function EditorCanvas({
  dashboardId,
  widgets,
  widgetsKey,
  canExecute,
  selectedId,
  onSelect,
  onAdd,
  onDeleted,
}: {
  dashboardId: string;
  widgets: Widget[];
  widgetsKey: readonly unknown[];
  canExecute: boolean;
  selectedId: string | null;
  onSelect: (widget: Widget) => void;
  onAdd: () => void;
  onDeleted: (widgetId: string) => void;
}) {
  const queryClient = useQueryClient();
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Widget | null>(null);

  const execution = useQuery({
    queryKey: ["dashboards", "execution", dashboardId],
    queryFn: () => dashboardsApi.execute(dashboardId),
    enabled: canExecute && widgets.length > 0,
  });
  const results = new Map((execution.data ?? []).map((entry) => [entry.widgetId, entry]));

  const layout = useMutation({
    mutationFn: ({ changes }: { changes: ReturnType<typeof changedPositions> }) =>
      Promise.all(
        changes.map((c) => dashboardsApi.updateWidget(dashboardId, c.id, { position: c.position })),
      ),
    // One save at a time, in order, so quick moves cannot overtake each other.
    scope: { id: `dashboard-layout-${dashboardId}` },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : "Unable to save the layout");
      void queryClient.invalidateQueries({ queryKey: widgetsKey });
    },
  });
  const applyLayout = (next: Map<string, WidgetPosition>) => {
    const changes = changedPositions(widgets, next);
    if (!changes.length) return;
    void queryClient.cancelQueries({ queryKey: widgetsKey });
    queryClient.setQueryData<WidgetPage>(widgetsKey, (page) =>
      page
        ? {
            ...page,
            data: orderWidgets(
              page.data.map((w) => ({ ...w, position: next.get(w._id) ?? w.position }) as Widget),
            ),
          }
        : page,
    );
    layout.mutate({ changes });
  };

  const remove = useMutation({
    mutationFn: (id: string) => dashboardsApi.removeWidget(dashboardId, id),
    onSuccess: (_result, id) => {
      toast.success("Widget deleted");
      setDeleting(null);
      onDeleted(id);
    },
    onError: (error) =>
      toast.error(error instanceof Error ? error.message : "Unable to delete the widget"),
  });

  if (!widgets.length)
    return (
      <div className="flex min-h-[28rem] flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card px-6 text-center">
        <p className="text-lg font-semibold">This dashboard is empty</p>
        <p className="mt-1.5 max-w-sm text-sm leading-6 text-muted-foreground">
          Choose a dataset in the panel and pick a suggested chart. It appears here as soon as you
          add it.
        </p>
      </div>
    );

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {widgets.map((widget, index) => {
          const entry = results.get(widget._id);
          return (
            <article
              key={widget._id}
              aria-label={widget.name}
              onDragOver={(event) => {
                if (!dragging) return;
                event.preventDefault();
                setOver(widget._id);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragging) applyLayout(placeWidget(widgets, dragging, widget._id));
                setDragging(null);
                setOver(null);
              }}
              className={cn(
                "min-w-0 rounded-xl border bg-card shadow-card transition-[border-color,opacity]",
                columnSpanClass(widget.position),
                widget.type === "kpi" && "self-start",
                selectedId === widget._id
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border hover:border-primary/40",
                dragging === widget._id && "opacity-40",
                over === widget._id && dragging !== widget._id && "border-dashed border-primary",
              )}
            >
              <header className="flex items-center gap-1 px-2 pt-2">
                <span
                  draggable
                  title="Drag to move"
                  aria-hidden="true"
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", widget._id);
                    const tile = event.currentTarget.closest("article");
                    if (tile) event.dataTransfer.setDragImage(tile, 16, 16);
                    setDragging(widget._id);
                  }}
                  onDragEnd={() => {
                    setDragging(null);
                    setOver(null);
                  }}
                  className="hidden cursor-grab rounded p-1.5 text-muted-foreground hover:bg-muted active:cursor-grabbing md:block"
                >
                  <GripVertical className="h-4 w-4" />
                </span>
                <button
                  type="button"
                  onClick={() => onSelect(widget)}
                  title={`Edit ${widget.name}`}
                  className="min-w-0 flex-1 truncate rounded px-1 py-1 text-left text-sm font-semibold hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {widget.name}
                </button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      aria-label={`Options for ${widget.name}`}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuItem onSelect={() => onSelect(widget)}>Edit</DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={index === 0}
                      onSelect={() => applyLayout(moveWidget(widgets, widget._id, -1))}
                    >
                      Move earlier
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={index === widgets.length - 1}
                      onSelect={() => applyLayout(moveWidget(widgets, widget._id, 1))}
                    >
                      Move later
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuLabel className="text-xs text-muted-foreground">
                      Width
                    </DropdownMenuLabel>
                    <DropdownMenuRadioGroup
                      value={String(widget.position?.w ?? "")}
                      onValueChange={(width) =>
                        applyLayout(resizeWidget(widgets, widget._id, Number(width)))
                      }
                    >
                      {WIDTH_OPTIONS.map((option) => (
                        <DropdownMenuRadioItem key={option.value} value={String(option.value)}>
                          {option.label}
                        </DropdownMenuRadioItem>
                      ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onSelect={() => setDeleting(widget)}
                    >
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </header>
              <div className="max-h-96 overflow-auto px-4 pb-4 pt-2">
                {entry?.error ? (
                  <p className="py-6 text-sm text-destructive">{entry.error.message}</p>
                ) : entry?.result ? (
                  <WidgetView type={widget.type} result={entry.result} height={220} />
                ) : execution.isFetching ? (
                  <Skeleton className="h-40 w-full" />
                ) : (
                  <p className="py-6 text-sm text-muted-foreground">
                    {canExecute
                      ? "The data for this widget could not be loaded."
                      : "You do not have permission to run this widget's query."}
                  </p>
                )}
              </div>
            </article>
          );
        })}
        <button
          type="button"
          onClick={onAdd}
          className="flex min-h-24 items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:col-span-12"
        >
          <Plus className="h-4 w-4" /> Add a widget
        </button>
      </div>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The widget is removed for everyone who can see this dashboard. Its dataset is kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (deleting) remove.mutate(deleting._id);
              }}
            >
              {remove.isPending ? "Deleting…" : "Delete widget"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
