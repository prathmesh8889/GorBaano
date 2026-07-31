"use strict";

const SUPABASE_URL = "https://akuobgrvltugfgqormlx.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_KzXQIFtihMb8byuCZmHpiA_f_p3dd5X";

if (!window.supabase?.createClient) {
  throw new Error("Supabase client library failed to load.");
}

window.gorbaanoSupabase = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);
