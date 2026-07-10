import { createBrowserClient } from "@supabase/ssr";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== "https://your-project-id.supabase.co" &&
    supabaseAnonKey !== "your-supabase-anon-key-here"
);

// Browser client from @supabase/ssr — cookie-aware so the auth session is shared
// with server components / proxy, while keeping full Realtime support. Same
// `supabase` export as before, so DataProvider / SimulationContext / org.ts are
// untouched. Falls back to placeholder creds so static build never crashes.
export const supabase = createBrowserClient(
  isSupabaseConfigured ? supabaseUrl : "https://placeholder-project.supabase.co",
  isSupabaseConfigured ? supabaseAnonKey : "placeholder-key"
);
