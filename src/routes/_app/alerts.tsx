import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";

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

function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Alerts</h1>
      <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card p-10 text-center">
        <Construction className="size-10 text-primary" aria-hidden />
        <p className="font-medium">Coming next</p>
        <p className="text-sm text-muted-foreground">Full alert history with filters.</p>
      </div>
    </div>
  );
}
