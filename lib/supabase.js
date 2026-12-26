import { createClient } from "@supabase/supabase-js";

// Base de la boutique Aubatifé. Adresse et clé publique fixées ici exprès :
// une intégration Vercel peut ajouter ses propres variables NEXT_PUBLIC_SUPABASE_* qui pointent vers une autre base.
export const SUPABASE_URL = "https://vpvlqetjnvpinasflkwu.supabase.co";
export const SUPABASE_CLE_PUBLIQUE = "sb_publishable_bi4q5M7XN0cev5_lZZwR5g_tMdE7gc5";

export const supabase = createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE);
