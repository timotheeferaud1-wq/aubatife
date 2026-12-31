import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin, rafraichirSite, nettoyer, CHAMPS_PRODUIT, CHAMPS_MODELE } from "@/lib/admin";

const non = (msg, status = 400) => NextResponse.json({ erreur: msg }, { status });

// Tous les produits, y compris ceux masqués du site, sauf les archivés (colonne archive : retirés de l'admin, gardés en base)
export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const db = supabaseAdmin();
  const [prods, cats] = await Promise.all([
    db.from("produits").select("*, produit_images(id, role, url, ordre)").eq("archive", false).order("ordre"),
    db.from("categories").select("id, nom, parent_id, ordre").order("ordre"),
  ]);
  if (prods.error || cats.error) return non((prods.error || cats.error).message, 500);
  return NextResponse.json({ produits: prods.data, categories: cats.data });
}

// Modifier un produit. Avec "toutLeModele", les champs communs s'appliquent à tous ses coloris.
export async function PATCH(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { slug, champs, toutLeModele } = await req.json().catch(() => ({}));
  if (!slug) return non("Produit manquant.");
  const propres = nettoyer(champs, CHAMPS_PRODUIT);
  if (!Object.keys(propres).length) return non("Rien à enregistrer.");
  if (propres.nom === "" || propres.couleur_label === "") return non("Le nom et la couleur ne peuvent pas être vides.");

  const db = supabaseAdmin();
  const { data: p, error: e1 } = await db.from("produits").select("modele").eq("slug", slug).single();
  if (e1) return non("Produit introuvable.", 404);

  const { error } = await db.from("produits").update(propres).eq("slug", slug);
  if (error) return non(error.message, 500);

  if (toutLeModele) {
    const communs = Object.fromEntries(Object.entries(propres).filter(([k]) => CHAMPS_MODELE.includes(k)));
    if (Object.keys(communs).length) {
      const { error: e2 } = await db.from("produits").update(communs).eq("modele", p.modele);
      if (e2) return non(e2.message, 500);
    }
  }
  rafraichirSite();
  return NextResponse.json({ ok: true });
}

// Créer un nouveau coloris à partir d'un produit existant (masqué tant qu'il n'est pas prêt)
export async function POST(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { depuis, couleur, couleur_label, couleur_hex } = await req.json().catch(() => ({}));
  const id = String(couleur || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!depuis || !id || !couleur_label) return non("Modèle de départ, couleur et nom de couleur obligatoires.");

  const db = supabaseAdmin();
  const { data: src, error: e1 } = await db.from("produits").select("*").eq("slug", depuis).single();
  if (e1) return non("Produit de départ introuvable.", 404);
  const slug = `${src.modele}-${id}`;
  const { data: max } = await db.from("produits").select("ordre").order("ordre", { ascending: false }).limit(1).single();

  const { created_at, ...copie } = src;
  const { error } = await db.from("produits").insert({
    ...copie, slug, couleur: id, couleur_label: String(couleur_label).slice(0, 80),
    couleur_hex: /^#[0-9a-f]{6}$/i.test(couleur_hex) ? couleur_hex : src.couleur_hex,
    images: [], stock: {}, actif: false, nouveau: true, ordre: (max?.ordre || 0) + 1,
  });
  if (error) return non(error.code === "23505" ? "Ce coloris existe déjà." : error.message, 400);
  return NextResponse.json({ slug });
}
