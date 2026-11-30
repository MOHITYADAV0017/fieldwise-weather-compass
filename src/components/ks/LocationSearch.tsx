import { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, MapPin, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { searchLocations, type GeoResult } from "@/services/weatherService";
import { cn } from "@/lib/utils";

export function LocationSearch({
  onSelect,
  placeholder = "Search village, town or district…",
  size = "md",
  className,
}: {
  onSelect: (r: GeoResult) => void;
  placeholder?: string;
  size?: "md" | "lg";
  className?: string;
}) {
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listId = useId();
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const { data = [], isFetching, isError } = useQuery({
    queryKey: ["geocode", debounced],
    queryFn: () => searchLocations(debounced),
    enabled: debounced.trim().length >= 2,
    staleTime: 1000 * 60 * 60,
  });

  const choose = (r: GeoResult) => {
    onSelect(r);
    setQ("");
    setOpen(false);
  };

  return (
    <div ref={wrap} className={cn("relative w-full", className)}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        role="combobox"
        aria-expanded={open && data.length > 0}
        aria-controls={listId}
        aria-label="Search location"
        value={q}
        placeholder={placeholder}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, data.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
          else if (e.key === "Enter" && data[active]) { e.preventDefault(); choose(data[active]); }
          else if (e.key === "Escape") setOpen(false);
        }}
        className={cn("rounded-xl bg-card pl-11 pr-10", size === "lg" ? "h-14 text-base" : "h-11")}
      />
      {isFetching && <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-muted-foreground" aria-label="Searching" />}
      {open && debounced.length >= 2 && !isFetching && (
        <ul id={listId} role="listbox" className="absolute z-50 mt-2 w-full overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-card">
          {isError && <li className="px-4 py-3 text-sm text-muted-foreground">Search unavailable. Check your connection.</li>}
          {!isError && data.length === 0 && <li className="px-4 py-3 text-sm text-muted-foreground">No places found.</li>}
          {data.map((r, i) => (
            <li key={r.id} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(r)}
                className={cn("flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left", i === active && "bg-accent text-accent-foreground")}
              >
                <MapPin className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{r.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{[r.admin1, r.country].filter(Boolean).join(", ")}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
