import { createClient } from "@supabase/supabase-js";
import type { Database } from "./types";

// Read-only data source for the women's team, separate from the men's client in ./client.ts.
const WOMEN_SUPABASE_URL = import.meta.env.VITE_WOMEN_SUPABASE_URL;
const WOMEN_SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_WOMEN_SUPABASE_PUBLISHABLE_KEY;

let _womenSupabase: ReturnType<typeof createClient<Database>> | undefined;

function createWomenSupabaseClient() {
  if (!WOMEN_SUPABASE_URL || !WOMEN_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error(
      "Missing women's Supabase environment variable(s): VITE_WOMEN_SUPABASE_URL, VITE_WOMEN_SUPABASE_PUBLISHABLE_KEY",
    );
  }
  return createClient<Database>(WOMEN_SUPABASE_URL, WOMEN_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export const womenSupabase = new Proxy({} as ReturnType<typeof createWomenSupabaseClient>, {
  get(_, prop, receiver) {
    if (!_womenSupabase) _womenSupabase = createWomenSupabaseClient();
    return Reflect.get(_womenSupabase, prop, receiver);
  },
});
