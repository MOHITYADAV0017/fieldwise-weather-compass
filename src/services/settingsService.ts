import { supabase } from "@/integrations/supabase/client";
import { thresholdsFromDb, thresholdsToDb, type Thresholds } from "@/lib/settingsStore";

export interface Notifications { email: boolean; sms: boolean; push: boolean }
export interface Units { temp: "C" | "F"; wind: "kmh" | "mph"; rain: "mm" | "in" }
export interface UserSettings { thresholds: Thresholds; notifications: Notifications; units: Units; language: string }

export const DEFAULT_NOTIFICATIONS: Notifications = { email: true, sms: false, push: false };
export const DEFAULT_UNITS: Units = { temp: "C", wind: "kmh", rain: "mm" };

const obj = (v: unknown) => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

async function uid() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Please log in again.");
  return data.user.id;
}

export const settingsService = {
  /** Creates the row with table defaults if the user has none yet. */
  async ensureDefaults(userId: string) {
    const { error } = await supabase.from("user_settings").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
    if (error) console.error("ensureDefaults", error);
  },

  async get(): Promise<UserSettings> {
    const id = await uid();
    let { data, error } = await supabase.from("user_settings").select("*").eq("user_id", id).maybeSingle();
    if (error) throw new Error("Couldn't load your settings.");
    if (!data) {
      await settingsService.ensureDefaults(id);
      ({ data } = await supabase.from("user_settings").select("*").eq("user_id", id).maybeSingle());
    }
    const n = obj(data?.notifications);
    const u = obj(data?.units);
    return {
      thresholds: thresholdsFromDb(data?.thresholds),
      notifications: { email: n["email"] !== false, sms: n["sms"] === true, push: n["push"] === true },
      units: {
        temp: u["temp"] === "F" ? "F" : "C",
        wind: u["wind"] === "mph" ? "mph" : "kmh",
        rain: u["rain"] === "in" ? "in" : "mm",
      },
      language: data?.language ?? "en",
    };
  },

  async save(s: UserSettings) {
    const id = await uid();
    const { error } = await supabase.from("user_settings").upsert({
      user_id: id,
      thresholds: { ...thresholdsToDb(s.thresholds) },
      notifications: { ...s.notifications },
      units: { ...s.units },
      language: s.language,
      updated_at: new Date().toISOString(),
    });
    if (error) throw new Error("Couldn't save your settings.");
  },
};
