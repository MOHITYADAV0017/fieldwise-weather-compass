import { Link } from "@tanstack/react-router";
import { format, parseISO } from "date-fns";
import { Bell, CheckCircle2, Sprout } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataCard } from "@/components/ks/DataCard";
import { SeverityBadge } from "@/components/ks/SeverityBadge";
import type { CropRecommendation, Season } from "@/services/cropService";
import type { FarmAlert } from "@/services/alertService";

export function CropCard({ crops, season, loading }: { crops?: CropRecommendation[] | undefined; season: Season; loading: boolean }) {
  return (
    <DataCard title={`Top crops · ${season}`} icon={<Sprout className="size-5 text-primary" aria-hidden />} source="KrishiSense model (preview)" loading={loading}>
      <ol className="space-y-3">
        {crops?.map((c, i) => (
          <li key={c.crop}>
            <div className="flex justify-between text-sm"><span className="font-medium">{i + 1}. {c.crop}</span><span className="font-semibold">{c.match}%</span></div>
            <div className="mt-1 h-2.5 rounded-full bg-muted" role="progressbar" aria-valuenow={c.match} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.crop} match`}>
              <div className="h-full rounded-full bg-primary" style={{ width: `${c.match}%` }} />
            </div>
          </li>
        ))}
      </ol>
      <Button asChild variant="outline" className="mt-5 h-11 w-full"><Link to="/crop-advisor">Open Crop Advisor</Link></Button>
      <p className="mt-3 text-xs text-muted-foreground">Advisory only — confirm with your local agriculture officer.</p>
    </DataCard>
  );
}

export function AlertsCard({ alerts, loading }: { alerts?: FarmAlert[] | undefined; loading: boolean }) {
  return (
    <DataCard title="Active alerts" icon={<Bell className="size-5 text-primary" aria-hidden />} source="Forecast vs your thresholds" loading={loading}>
      {alerts && alerts.length === 0 ? (
        <p className="flex items-center gap-2 rounded-xl bg-accent p-4 text-accent-foreground"><CheckCircle2 className="size-5" aria-hidden />No hazards expected this week.</p>
      ) : (
        <ul className="space-y-2">
          {alerts?.slice(0, 5).map((a) => (
            <li key={a.id} className="rounded-xl border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{a.type}</span>
                <SeverityBadge severity={a.severity} />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{a.date ? format(parseISO(a.date), "EEE d MMM") : ""} · {a.value} (limit {a.threshold})</p>
              <p className="mt-1 text-sm">{a.action}</p>
            </li>
          ))}
        </ul>
      )}
      <Button asChild variant="outline" className="mt-5 h-11 w-full"><Link to="/alerts">View all alerts</Link></Button>
    </DataCard>
  );
}
