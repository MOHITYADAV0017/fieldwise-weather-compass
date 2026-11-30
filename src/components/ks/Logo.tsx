import { Link } from "@tanstack/react-router";
import { Sprout } from "lucide-react";

export function Logo({ to = "/" }: { to?: "/" | "/dashboard" }) {
  return (
    <Link to={to} className="flex items-center gap-2 rounded-lg font-bold text-lg text-foreground" aria-label="KrishiSense home">
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
        <Sprout className="size-5" aria-hidden />
      </span>
      KrishiSense
    </Link>
  );
}
