import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { envoyerModele, MODELES, paramsDemande } from "@/lib/email";

export const dynamic = "force-dynamic";

// Lancé chaque matin par Vercel (vercel.json › crons) : mail « Alors, ça te plaît ? »
// aux clientes livrées depuis 5 jours, une seule fois par commande.
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ erreur: "Non autorisé." }, { status: 401 });
  }
  const db = supabaseAdmin();
  const jours = (n) => new Date(Date.now() - n * 864e5).toISOString();
  const { data, error } = await db.from("commandes")
    .select("*")
    .eq("statut", "livree").is("avis_envoye_le", null).eq("est_test", false)
    .lte("livree_le", jours(5)).gte("livree_le", jours(30));
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });

  const resultats = [];
  for (const c of data) {
    // La commande est d'abord marquée, pour ne jamais envoyer deux fois le même mail
    const { data: prise } = await db.from("commandes").update({ avis_envoye_le: new Date().toISOString() })
      .eq("id", c.id).is("avis_envoye_le", null).select("id");
    if (!prise?.length) continue;
    const params = paramsDemande({ numero: c.numero, client: c, total: c.total, lignes: c.lignes || [], date: c.created_at });
    const r = await envoyerModele({ modele: MODELES.avis(), a: c.email, nomA: c.nom, params });
    if (!r.envoye) await db.from("commandes").update({ avis_envoye_le: null }).eq("id", c.id); // réessayé demain
    resultats.push({ numero: c.numero, envoye: r.envoye });
  }
  return NextResponse.json({ ok: true, resultats });
}
