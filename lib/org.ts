import { supabase, isSupabaseConfigured } from "./supabase";

let cachedOrgId: string | null = null;

export async function getOrgId(): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase is not configured. Cannot resolve organization ID.");
  }

  if (cachedOrgId) return cachedOrgId;

  const { data, error } = await supabase
    .from("orgs")
    .select("id")
    .eq("slug", "demo-taxi")
    .single();

  if (error || !data) {
    console.error("Failed to fetch org_id for demo-taxi from Supabase orgs table:", error);
    throw new Error("Could not resolve organization ID. Check that orgs row for slug 'demo-taxi' exists.");
  }

  cachedOrgId = data.id;
  return data.id;
}
