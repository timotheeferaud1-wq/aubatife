import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { clientConnecte } from "@/lib/comptes";
import { actionPanier } from "@/lib/slack";

// Un ajout au panier (envoyé en arrière-plan par le navigateur), pour les statistiques du tableau de bord
export async function POST(req) {
  const corps = await req.json().catch(() => ({}));
  const slug = String(corps.slug || "");
  if (!/^[a-z0-9-]{2,100}$/.test(slug)) return NextResponse.json({ ok: false }, { status: 400 });
  const db = supabaseAdmin();
  const client = await clientConnecte(db).catch(() => null);
  await db.from("evenements_panier").insert({
    slug,
    taille: String(corps.taille || "").slice(0, 30) || null,
    quantite: Math.min(50, Math.max(1, parseInt(corps.quantite, 10) || 1)),
    source: corps.source === "look" ? "look" : "fiche",
    visiteur: /^[a-z0-9-]{8,40}$/i.test(corps.visiteur || "") ? corps.visiteur : null,
    client_id: client?.id || null,
  });
  await actionPanier(db, { slug, taille: String(corps.taille || "").slice(0, 30), quantite: Math.min(50, Math.max(1, parseInt(corps.quantite, 10) || 1)), client }).catch(() => {});
  return NextResponse.json({ ok: true });
}
