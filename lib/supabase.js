import { createClient } from "@supabase/supabase-js";

// Valeurs publiques (sans risque) utilisées si les variables Vercel ne sont pas encore définies.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hlscbfhirxkorrnhjvzy.supabase.co",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_jnrCmsaGVlu7qjrWp245qA_yHbFG0Od"
);
