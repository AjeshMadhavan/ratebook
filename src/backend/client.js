import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
export const demo = import.meta.env.DEV && !url && !key;
function connect() {
  if (!url || !key || !key.startsWith("sb_publishable_")) return null;
  try {
    return createClient(url, key);
  } catch {
    return null;
  }
}
export const client = connect();
