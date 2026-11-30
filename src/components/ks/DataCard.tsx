import type { ReactNode } from "react";
import { formatDistanceToNow } from "date-fns";
import { CloudOff, Satellite } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function DataCard({
  title,
  icon,
  source,
  updatedAt,
  stale,
  loading,
  error,
  children,
  className,
  modelBased = true,
}: {
  title: string;
  icon?: ReactNode;
  source?: string | undefined;
  updatedAt?: number | undefined;
  stale?: boolean | undefined;
  loading?: boolean;
  error?: string | null | undefined;
  children?: ReactNode;
  className?: string | undefined;
  modelBased?: boolean;
}) {
  return (
    <section aria-label={title} className={cn("flex flex-col rounded-2xl border bg-card p-5 text-card-foreground shadow-card", className)}>
      <header className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {icon}
          {title}
        </h2>
        {modelBased && (
          <Badge variant="secondary" className="gap-1 rounded-full font-medium">
            <Satellite className="size-3" aria-hidden /> Model-based data
          </Badge>
        )}
      </header>
      {stale && (
        <div role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-warning/20 px-3 py-2 text-sm font-medium text-warning-foreground dark:text-warning">
          <CloudOff className="size-4 shrink-0" aria-hidden /> Showing cached data — live source unreachable
        </div>
      )}
      <div className="flex-1">
        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading">
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : error ? (
          <p className="rounded-xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">{error}</p>
        ) : (
          children
        )}
      </div>
      {(source || updatedAt) && (
        <footer className="mt-4 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
          {source && <span>Source: {source}</span>}
          {updatedAt && !loading && <span>Last updated {formatDistanceToNow(updatedAt, { addSuffix: true })}</span>}
        </footer>
      )}
    </section>
  );
}
