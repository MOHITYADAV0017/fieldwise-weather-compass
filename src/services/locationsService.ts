import { supabase } from "@/integrations/supabase/client";

export interface SavedLocation { id: string; name: string; latitude: number; longitude: number; is_default: boolean; created_at: string }

async function uid() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Please log in again.");
  return data.user.id;
}

export const locationsService = {
  async list(): Promise<SavedLocation[]> {
    const { data, error } = await supabase
      .from("saved_locations").select("id,name,latitude,longitude,is_default,created_at")
      .order("is_default", { ascending: false }).order("created_at", { ascending: true });
    if (error) throw new Error("Couldn't load your locations.");
    return data;
  },

  async add(loc: { name: string; latitude: number; longitude: number }): Promise<void> {
    const user_id = await uid();
    const existing = await locationsService.list();
    if (existing.some((l) => Math.abs(l.latitude - loc.latitude) < 1e-4 && Math.abs(l.longitude - loc.longitude) < 1e-4))
      throw new Error("This place is already saved.");
    const { error } = await supabase.from("saved_locations").insert({ ...loc, user_id, is_default: existing.length === 0 });
    if (error) throw new Error("Couldn't save this place.");
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from("saved_locations").delete().eq("id", id);
    if (error) throw new Error("Couldn't delete this place.");
  },

  async setDefault(id: string): Promise<void> {
    const user_id = await uid();
    const off = await supabase.from("saved_locations").update({ is_default: false }).eq("user_id", user_id).neq("id", id);
    if (off.error) throw new Error("Couldn't change the default place.");
    const on = await supabase.from("saved_locations").update({ is_default: true }).eq("id", id);
    if (on.error) throw new Error("Couldn't change the default place.");
  },
};
