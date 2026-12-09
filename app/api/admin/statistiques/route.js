import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin } from "@/lib/admin";

// Ajouts au panier (90 derniers jours) et abonnés à la lettre de l'atelier
export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return NextResponse.json({ erreur: refus }, { status: 401 });
  const db = supabaseAdmin();
  const depuis = new Date(Date.now() - 90 * 864e5).toISOString();
  const [ajouts, abonnes] = await Promise.all([
    db.from("evenements_panier").select("created_at, slug, taille, quantite, source, visiteur, client_id").eq("est_test", false).gte("created_at", depuis).order("created_at", { ascending: false }).limit(5000),
    db.from("abonnes_newsletter").select("email, prenom, source, abonne, abonne_le, desabonne_le").eq("est_test", false).order("abonne_le", { ascending: false }),
  ]);
  if (ajouts.error || abonnes.error) return NextResponse.json({ erreur: (ajouts.error || abonnes.error).message }, { status: 500 });
  return NextResponse.json({ ajouts: ajouts.data, abonnes: abonnes.data });
}
