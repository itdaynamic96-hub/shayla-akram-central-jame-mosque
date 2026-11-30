import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// One read-only client is shared by the public homepage and donation module.
// This avoids creating competing GoTrueClient instances in the same tab.
const cfg = window.SUPABASE_CONFIG || {};
const configured = Boolean(cfg.url && cfg.anonKey && !cfg.url.includes("YOUR-PROJECT") && !cfg.anonKey.includes("YOUR_"));
export const supabase = configured ? createClient(cfg.url, cfg.anonKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
    storageKey: "mosque-public-readonly-auth"
  }
}) : null;
