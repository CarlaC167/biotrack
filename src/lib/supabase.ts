import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
export const configured = Boolean(SUPABASE_URL && ANON_KEY);

export const supabase = createClient(SUPABASE_URL || "https://example.supabase.co", ANON_KEY || "missing");
export const anonKey = ANON_KEY;
