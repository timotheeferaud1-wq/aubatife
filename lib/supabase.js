import { createClient } from "@supabase/supabase-js";

// Valeurs publiques (sans risque) utilisées si les variables Vercel ne sont pas encore définies.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://lnrmumgfnlgoemlsxaec.supabase.co",
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_RVEvlGu3ZczNxsZMD-iC7Q_bntpIjlT"
);
