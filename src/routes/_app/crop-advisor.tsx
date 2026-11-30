import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";

export const Route = createFileRoute("/_app/crop-advisor")({
  head: () => ({
    meta: [
      { title: "Crop Advisor — KrishiSense" },
      { name: "description", content: "Enter soil and weather values for ranked crop suggestions." },
      { property: "og:title", content: "Crop Advisor — KrishiSense" },
      { property: "og:description", content: "Enter soil and weather values for ranked crop suggestions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Crop Advisor</h1>
      <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed bg-card p-10 text-center">
        <Construction className="size-10 text-primary" aria-hidden />
        <p className="font-medium">Coming next</p>
        <p className="text-sm text-muted-foreground">Enter soil and weather values for ranked crop suggestions.</p>
      </div>
    </div>
  );
}
