import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function AboutDataModal({ trigger }: { trigger?: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="ghost" className="h-11 gap-2">
            <Info className="size-4" aria-hidden /> About data
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>About / Data Sources & Limitations</DialogTitle>
          <DialogDescription>Please read before making farm decisions.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 text-sm leading-relaxed">
          <p className="rounded-xl bg-warning/20 p-3 font-medium">
            All data in KrishiSense is model- or satellite-based. It does not come from sensors in your field and may differ from actual conditions.
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li><strong>Weather & soil temperature/moisture:</strong> Open-Meteo forecast API, derived from global weather models (roughly 1–11 km grid).</li>
            <li><strong>Soil composition (sand, silt, clay, pH, organic carbon):</strong> ISRIC SoilGrids v2.0, a machine-learning map at 250 m resolution for the top 0–5 cm.</li>
            <li><strong>Crop recommendations and alerts</strong> are advisory only. Consult your local Krishi Vigyan Kendra or agronomist before acting.</li>
            <li>Data is cached on your device (weather 30 min, soil 1 hour, composition 30 days) so the app keeps working on weak networks.</li>
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  );
}
