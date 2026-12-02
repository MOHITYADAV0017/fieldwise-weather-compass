import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { CheckCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SeverityBadge } from "@/components/ks/SeverityBadge";
import { listStoredAlerts, markAlertsRead, type Severity } from "@/services/alertService";

export const Route = createFileRoute("/_app/alerts")({
  head: () => ({
    meta: [
      { title: "Alerts — KrishiSense" },
      { name: "description", content: "Full alert history with filters." },
      { property: "og:title", content: "Alerts — KrishiSense" },
      { property: "og:description", content: "Full alert history with filters." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const asSeverity = (s: string): Severity => (s === "critical" || s === "warning" ? s : "info");

function Page() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["storedAlerts"], queryFn: listStoredAlerts });
  const mark = useMutation({
    mutationFn: markAlertsRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["storedAlerts"] }),
    onError: (e: Error) => toast.error(e.message),
  });
  const unread = q.data?.filter((a) => !a.is_read) ?? [];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0"><h1 className="text-2xl font-bold">Alerts</h1><p className="text-sm text-muted-foreground">{unread.length} unread</p></div>
        <Button variant="outline" className="h-11" disabled={!unread.length || mark.isPending} onClick={() => mark.mutate(unread.map((a) => a.id))}>
          <CheckCheck className="size-4" aria-hidden />Mark all read
        </Button>
      </div>
      <div className="mt-6 space-y-3">
        {q.isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden />Loading…</p>}
        {q.isError && <p role="alert" className="text-sm text-destructive">{q.error.message}</p>}
        {q.data?.length === 0 && <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">No alerts yet. They appear here when the dashboard spots risky weather.</p>}
        {q.data?.map((a) => {
          const [date, ...rest] = (a.message ?? "").split(" · ");
          const day = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? format(parseISO(date), "EEE d MMM") : null;
          return (
            <div key={a.id} className={`rounded-2xl border p-4 ${a.is_read ? "bg-card opacity-70" : "bg-card"}`}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">{a.type}<SeverityBadge severity={asSeverity(a.severity)} />{!a.is_read && <span className="text-xs font-medium text-primary">New</span>}</p>
                  <p className="mt-0.5 truncate text-xs text-muted-foreground">{a.location_name}{day ? ` · ${day}` : ""}</p>
                  <p className="mt-2 text-sm">{day ? rest.join(" · ") : a.message}</p>
                  {a.value != null && <p className="mt-1 text-xs text-muted-foreground">Value {a.value}{a.threshold != null ? ` · threshold ${a.threshold}` : ""}</p>}
                </div>
                {!a.is_read && <Button variant="ghost" className="h-11" onClick={() => mark.mutate([a.id])} disabled={mark.isPending}>Mark read</Button>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
