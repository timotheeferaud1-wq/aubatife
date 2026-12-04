import { createClient } from "@supabase/supabase-js";

// Client serveur uniquement (clé secrète) : ne jamais l'importer dans un composant client.
export function supabaseAdmin() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lnrmumgfnlgoemlsxaec.supabase.co",
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
}
