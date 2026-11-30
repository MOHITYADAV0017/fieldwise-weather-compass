import type { Severity } from "@/services/alertService";
import { cn } from "@/lib/utils";

const styles: Record<Severity, string> = {
  info: "bg-info text-info-foreground",
  warning: "bg-warning text-warning-foreground",
  critical: "bg-critical text-critical-foreground",
};
const labels: Record<Severity, string> = { info: "Info", warning: "Warning", critical: "Critical" };

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", styles[severity])}>{labels[severity]}</span>;
}
