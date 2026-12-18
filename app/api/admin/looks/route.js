import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin, rafraichirSite } from "@/lib/admin";

const non = (msg, status = 400) => NextResponse.json({ erreur: msg }, { status });
const pct = (v) => Math.min(100, Math.max(0, Math.round(Number(v) * 10) / 10));

export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { data, error } = await supabaseAdmin()
    .from("looks").select("id, titre, image, description, ordre, actif, look_points(id, produit_slug, x, y)").order("ordre");
  if (error) return non(error.message, 500);
  return NextResponse.json({ looks: data });
}

// Créer un look : formulaire avec titre, description et photo
export async function POST(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const form = await req.formData();
  const titre = String(form.get("titre") || "").trim().slice(0, 120);
  const description = String(form.get("description") || "").trim().slice(0, 500);
  const fichier = form.get("image");
  if (!titre || !fichier || typeof fichier === "string") return non("Titre et photo obligatoires.");
  if (!fichier.type.startsWith("image/")) return non("Ce fichier n'est pas une image.");
  if (fichier.size > 10 * 1024 * 1024) return non("Image trop lourde (10 Mo max).");

  const db = supabaseAdmin();
  const id = `${titre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;
  const ext = (fichier.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
  const chemin = `looks/${id}.${ext}`;
  const { error: eUp } = await db.storage.from("produits").upload(chemin, fichier, { contentType: fichier.type });
  if (eUp) return non(eUp.message, 500);
  const image = db.storage.from("produits").getPublicUrl(chemin).data.publicUrl;

  const { data: max } = await db.from("looks").select("ordre").order("ordre", { ascending: false }).limit(1).single();
  const { error } = await db.from("looks").insert({ id, titre, description, image, ordre: (max?.ordre || 0) + 1, actif: false });
  if (error) return non(error.message, 500);
  return NextResponse.json({ id });
}

// Modifier un look ou ses points.
// { id, champs } · { action: "point", look_id, produit_slug, x, y } · { action: "deplacer", point_id, x, y } · { action: "retirer", point_id }
export async function PATCH(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const corps = await req.json().catch(() => ({}));
  const db = supabaseAdmin();
  let resultat = { ok: true };

  // Nouvel ordre d'affichage : la liste des looks, du premier au dernier (positions 1, 2, 3…)
  if (corps.action === "reordonner") {
    const ids = Array.isArray(corps.ids) ? corps.ids.map(String).slice(0, 200) : [];
    const res = await Promise.all(ids.map((id, i) => db.from("looks").update({ ordre: i + 1 }).eq("id", id)));
    const err = res.find((r) => r.error)?.error;
    if (err) return NextResponse.json({ erreur: err.message }, { status: 500 });
    return NextResponse.json({ ok: true });
  }
  if (corps.action === "point") {
    if (!corps.look_id || !corps.produit_slug) return non("Look et produit obligatoires.");
    const { data, error } = await db.from("look_points")
      .insert({ look_id: corps.look_id, produit_slug: corps.produit_slug, x: pct(corps.x), y: pct(corps.y) }).select("id, produit_slug, x, y").single();
    if (error) return non(error.message, 500);
    resultat = data;
  } else if (corps.action === "deplacer") {
    const { error } = await db.from("look_points").update({ x: pct(corps.x), y: pct(corps.y) }).eq("id", corps.point_id);
    if (error) return non(error.message, 500);
  } else if (corps.action === "retirer") {
    const { error } = await db.from("look_points").delete().eq("id", corps.point_id);
    if (error) return non(error.message, 500);
  } else {
    const c = corps.champs || {};
    const maj = {};
    if (typeof c.titre === "string" && c.titre.trim()) maj.titre = c.titre.trim().slice(0, 120);
    if (typeof c.description === "string") maj.description = c.description.trim().slice(0, 500);
    if (c.actif !== undefined) maj.actif = !!c.actif;
    if (Number.isFinite(parseInt(c.ordre, 10))) maj.ordre = parseInt(c.ordre, 10);
    if (!corps.id || !Object.keys(maj).length) return non("Rien à enregistrer.");
    const { error } = await db.from("looks").update(maj).eq("id", corps.id);
    if (error) return non(error.message, 500);
  }
  rafraichirSite();
  return NextResponse.json(resultat);
}
