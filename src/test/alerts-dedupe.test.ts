import { describe, expect, it, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { alertMessage, newAlertsOnly, type FarmAlert } from "@/services/alertService";
import { thresholdsFromDb, thresholdsToDb } from "@/lib/settingsStore";

const a = (type: FarmAlert["type"], date: string): FarmAlert => ({ id: `${type}-${date}`, type, severity: "warning", date, value: "1", threshold: "2", action: "Do X" });

describe("alert de-duplication", () => {
  it("skips an alert already stored for the same location, type and date", () => {
    const existing = [{ location_name: "Ludhiana", type: "Frost", message: alertMessage(a("Frost", "2026-12-03")) }];
    expect(newAlertsOnly("Ludhiana", [a("Frost", "2026-12-03")], existing)).toHaveLength(0);
  });
  it("keeps alerts that differ in date, type or location", () => {
    const existing = [{ location_name: "Ludhiana", type: "Frost", message: alertMessage(a("Frost", "2026-12-03")) }];
    expect(newAlertsOnly("Ludhiana", [a("Frost", "2026-12-04"), a("Heatwave", "2026-12-03")], existing)).toHaveLength(2);
    expect(newAlertsOnly("Amritsar", [a("Frost", "2026-12-03")], existing)).toHaveLength(1);
  });
});

describe("thresholds mapping", () => {
  it("round-trips through the database shape", () => {
    const t = { frostC: 1, heatC: 40, windKmh: 30, rainMm: 60 };
    expect(thresholdsFromDb(thresholdsToDb(t))).toEqual(t);
  });
});
