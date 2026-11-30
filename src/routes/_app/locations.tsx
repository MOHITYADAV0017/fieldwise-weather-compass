import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";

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
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">My Locations</h1>
      <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card p-10 text-center">
        <Construction className="size-10 text-primary" aria-hidden />
        <p className="font-medium">Coming next</p>
        <p className="text-sm text-muted-foreground">Save several fields and switch between them.</p>
      </div>
    </div>
  );
}
