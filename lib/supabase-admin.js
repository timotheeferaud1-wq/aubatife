import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./supabase";

// Clé secrète de la base de la boutique, dans la variable Vercel BOUTIQUE_SUPABASE_SECRET.
// Nom volontairement différent de SUPABASE_SERVICE_ROLE_KEY, que l'intégration Vercel remplit avec la clé d'une autre base.
export const cleSecrete = () => process.env.BOUTIQUE_SUPABASE_SECRET;

// Client serveur uniquement : ne jamais l'importer dans un composant client.
export function supabaseAdmin() {
  return createClient(SUPABASE_URL, cleSecrete(), { auth: { persistSession: false } });
}
