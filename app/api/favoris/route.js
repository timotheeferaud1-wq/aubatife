import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { clientConnecte } from "@/lib/comptes";
import { actionFavori } from "@/lib/slack";

const SLUG = /^[a-z0-9-]{2,100}$/;

// Un cœur ajouté ou retiré : enregistré pour les statistiques, et sur le compte si la cliente est connectée
export async function POST(req) {
  const { slug, actif } = await req.json().catch(() => ({}));
  if (!SLUG.test(slug || "")) return NextResponse.json({ erreur: "Pièce inconnue." }, { status: 400 });
  const db = supabaseAdmin();
  const client = await clientConnecte(db).catch(() => null);
  await db.from("evenements_favoris").insert({ slug, action: actif ? "ajout" : "retrait", client_id: client?.id || null });
  if (actif) await actionFavori(db, { slug, client }).catch(() => {});
  if (client) {
    if (actif) await db.from("favoris").upsert({ client_id: client.id, slug }, { onConflict: "client_id,slug", ignoreDuplicates: true });
    else await db.from("favoris").delete().eq("client_id", client.id).eq("slug", slug);
  }
  return NextResponse.json({ ok: true, connecte: !!client });
}

// Synchronisation : les favoris du navigateur rejoignent le compte, et on renvoie ceux du compte
export async function PUT(req) {
  const { slugs } = await req.json().catch(() => ({}));
  const db = supabaseAdmin();
  const client = await clientConnecte(db).catch(() => null);
  if (!client) return NextResponse.json({ connecte: false });
  const locaux = (Array.isArray(slugs) ? slugs : []).filter((s) => SLUG.test(s)).slice(0, 200);
  if (locaux.length) await db.from("favoris").upsert(locaux.map((slug) => ({ client_id: client.id, slug })), { onConflict: "client_id,slug", ignoreDuplicates: true });
  const { data } = await db.from("favoris").select("slug").eq("client_id", client.id).order("created_at");
  return NextResponse.json({ connecte: true, favoris: (data || []).map((f) => f.slug) });
}
