import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/hooks/useAuth";
import { settingsService, type UserSettings } from "@/services/settingsService";
import type { Thresholds } from "@/lib/settingsStore";

export const Route = createFileRoute("/_app/settings")({
  head: () => ({
    meta: [
      { title: "Settings — KrishiSense" },
      { name: "description", content: "Alert thresholds, notifications, units and language." },
      { property: "og:title", content: "Settings — KrishiSense" },
      { property: "og:description", content: "Alert thresholds, notifications, units and language." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const TH: { key: keyof Thresholds; label: string }[] = [
  { key: "frostC", label: "Frost below (°C)" },
  { key: "heatC", label: "Heatwave above (°C)" },
  { key: "windKmh", label: "High wind above (km/h)" },
  { key: "rainMm", label: "Heavy rain above (mm/day)" },
];
const sel = "mt-1.5 h-12 w-full rounded-md border bg-background px-3 text-sm";

function Page() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["settings", user?.id], queryFn: settingsService.get, enabled: !!user });
  const [s, setS] = useState<UserSettings | null>(null);
  useEffect(() => { if (q.data) setS(q.data); }, [q.data]);
  const save = useMutation({
    mutationFn: settingsService.save,
    onSuccess: () => { toast.success("Settings saved"); void qc.invalidateQueries({ queryKey: ["settings"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!s) return <div className="mx-auto max-w-3xl"><h1 className="text-2xl font-bold">Settings</h1>
    {q.isError ? <p role="alert" className="mt-6 text-sm text-destructive">{q.error.message}</p> : <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" aria-hidden />Loading…</p>}</div>;

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Settings</h1>
      <form className="mt-6 space-y-6" onSubmit={(e) => { e.preventDefault(); save.mutate(s); }}>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="font-semibold">Alert thresholds</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {TH.map((t) => (
              <div key={t.key}>
                <Label htmlFor={t.key}>{t.label}</Label>
                <Input id={t.key} type="number" step="any" className="mt-1.5 h-12" value={s.thresholds[t.key]}
                  onChange={(e) => setS({ ...s, thresholds: { ...s.thresholds, [t.key]: Number(e.target.value) } })} />
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="font-semibold">Notifications</h2>
          <div className="mt-4 space-y-3">
            {(["email", "sms", "push"] as const).map((k) => (
              <div key={k} className="flex min-h-11 items-center justify-between">
                <Label htmlFor={`n-${k}`}>{k === "sms" ? "SMS" : k === "push" ? "Push" : "Email"}</Label>
                <Switch id={`n-${k}`} checked={s.notifications[k]} onCheckedChange={(v) => setS({ ...s, notifications: { ...s.notifications, [k]: v } })} />
              </div>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border bg-card p-5">
          <h2 className="font-semibold">Units & language</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div><Label htmlFor="u-temp">Temperature</Label>
              <select id="u-temp" className={sel} value={s.units.temp} onChange={(e) => setS({ ...s, units: { ...s.units, temp: e.target.value === "F" ? "F" : "C" } })}><option value="C">°C</option><option value="F">°F</option></select></div>
            <div><Label htmlFor="u-wind">Wind</Label>
              <select id="u-wind" className={sel} value={s.units.wind} onChange={(e) => setS({ ...s, units: { ...s.units, wind: e.target.value === "mph" ? "mph" : "kmh" } })}><option value="kmh">km/h</option><option value="mph">mph</option></select></div>
            <div><Label htmlFor="u-rain">Rain</Label>
              <select id="u-rain" className={sel} value={s.units.rain} onChange={(e) => setS({ ...s, units: { ...s.units, rain: e.target.value === "in" ? "in" : "mm" } })}><option value="mm">mm</option><option value="in">inches</option></select></div>
            <div><Label htmlFor="lang">Language</Label>
              <select id="lang" className={sel} value={s.language} onChange={(e) => setS({ ...s, language: e.target.value })}><option value="en">English</option><option value="hi">हिन्दी</option><option value="pa">ਪੰਜਾਬੀ</option></select></div>
          </div>
        </section>
        <Button type="submit" className="h-12 w-full text-base" disabled={save.isPending}>
          {save.isPending && <Loader2 className="size-4 animate-spin" aria-hidden />} Save settings
        </Button>
      </form>
    </div>
  );
}
