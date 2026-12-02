import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, MapPin, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { LocationSearch } from "@/components/ks/LocationSearch";
import { formatPlace, setActiveLocation, useActiveLocation } from "@/lib/locationStore";
import { locationsService, type SavedLocation } from "@/services/locationsService";

export const Route = createFileRoute("/_app/locations")({
  head: () => ({
    meta: [
      { title: "My Locations — KrishiSense" },
      { name: "description", content: "Save several fields and switch between them." },
      { property: "og:title", content: "My Locations — KrishiSense" },
      { property: "og:description", content: "Save several fields and switch between them." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const qc = useQueryClient();
  const active = useActiveLocation();
  const list = useQuery({ queryKey: ["locations"], queryFn: locationsService.list });
  const done = () => qc.invalidateQueries({ queryKey: ["locations"] });
  const onErr = (e: Error) => toast.error(e.message);
  const add = useMutation({ mutationFn: locationsService.add, onSuccess: () => { toast.success("Place saved"); void done(); }, onError: onErr });
  const remove = useMutation({ mutationFn: locationsService.remove, onSuccess: done, onError: onErr });
  const setDef = useMutation({ mutationFn: locationsService.setDefault, onSuccess: done, onError: onErr });
  const view = (l: SavedLocation) => setActiveLocation({ id: l.id, name: l.name, latitude: l.latitude, longitude: l.longitude });

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">My Locations</h1>
      <p className="mt-1 text-sm text-muted-foreground">Save your fields and pick one as the default.</p>
      <div className="mt-6 rounded-2xl border bg-card p-5">
        <p className="mb-2 text-sm font-medium">Add a place</p>
        <LocationSearch onSelect={(r) => add.mutate({ name: formatPlace(r), latitude: r.latitude, longitude: r.longitude })} />
      </div>
      <div className="mt-6 space-y-3">
        {list.isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden />Loading…</p>}
        {list.isError && <p role="alert" className="text-sm text-destructive">{list.error.message}</p>}
        {list.data?.length === 0 && <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-sm text-muted-foreground">No saved places yet. Search above to add one.</p>}
        {list.data?.map((l) => {
          const isActive = Math.abs(active.latitude - l.latitude) < 1e-4 && Math.abs(active.longitude - l.longitude) < 1e-4;
          return (
            <div key={l.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-medium"><MapPin className="size-4 shrink-0 text-primary" aria-hidden /><span className="truncate">{l.name}</span></p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {l.latitude.toFixed(3)}, {l.longitude.toFixed(3)}{l.is_default ? " · Default" : ""}{isActive ? " · Showing on dashboard" : ""}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="outline" className="h-11" onClick={() => view(l)} disabled={isActive}>View</Button>
                <Button variant="ghost" size="icon" className="size-11" aria-label={l.is_default ? `${l.name} is the default` : `Make ${l.name} default`} disabled={l.is_default || setDef.isPending} onClick={() => setDef.mutate(l.id)}>
                  <Star className={l.is_default ? "size-5 fill-primary text-primary" : "size-5"} aria-hidden />
                </Button>
                <Button variant="ghost" size="icon" className="size-11" aria-label={`Delete ${l.name}`} disabled={remove.isPending} onClick={() => remove.mutate(l.id)}>
                  <Trash2 className="size-5" aria-hidden />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
