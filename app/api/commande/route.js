import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

const texte = (v, max) => String(v ?? "").trim().slice(0, max);

export async function POST(req) {
  const corps = await req.json().catch(() => ({}));
  const client = {
    nom: texte(corps.nom, 120),
    email: texte(corps.email, 200),
    telephone: texte(corps.telephone, 40) || null,
    adresse: texte(corps.adresse, 500),
    message: texte(corps.message, 2000) || null,
  };
  if (!client.nom || !/^\S+@\S+\.\S+$/.test(client.email) || !client.adresse) {
    return NextResponse.json({ erreur: "Nom, e-mail et adresse sont obligatoires." }, { status: 400 });
  }

  const demandees = Array.isArray(corps.lignes) ? corps.lignes.slice(0, 50) : [];
  if (!demandees.length) return NextResponse.json({ erreur: "Ton panier est vide." }, { status: 400 });

  const db = supabaseAdmin();

  // Les prix sont relus dans la base : le navigateur ne décide jamais du montant.
  const slugs = [...new Set(demandees.map((l) => String(l.slug)))];
  const { data: produits, error: errProduits } = await db
    .from("produits").select("slug, nom, couleur_label, prix, tailles, stock, sur_commande").in("slug", slugs).eq("actif", true);
  if (errProduits) return NextResponse.json({ erreur: errProduits.message }, { status: 500 });

  const lignes = [];
  for (const l of demandees) {
    const p = produits.find((x) => x.slug === l.slug);
    const quantite = Math.min(20, Math.max(1, parseInt(l.quantite, 10) || 0));
    if (!p || !p.tailles.includes(l.taille)) continue;
    // Taille suivie en stock, épuisée et non cousue à la commande : refusée
    const enStock = p.stock?.[l.taille];
    if (enStock !== undefined && !p.sur_commande && enStock < quantite) {
      return NextResponse.json({ erreur: `${p.nom} ${p.couleur_label.toLowerCase()} en ${l.taille} : plus que ${enStock} en stock.` }, { status: 409 });
    }
    lignes.push({ slug: p.slug, nom: `${p.nom} ${p.couleur_label.toLowerCase()}`, taille: l.taille, quantite, prix_unitaire: Number(p.prix) });
  }
  if (!lignes.length) return NextResponse.json({ erreur: "Ces pièces ne sont plus disponibles." }, { status: 400 });

  const total = lignes.reduce((s, l) => s + l.prix_unitaire * l.quantite, 0);
  const { data, error } = await db.from("commandes").insert({ ...client, lignes, total }).select("numero").single();
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });

  // Le stock des tailles suivies diminue
  await Promise.all(lignes.map((l) => db.rpc("decrementer_stock", { p_slug: l.slug, p_taille: l.taille, p_quantite: l.quantite })));

  return NextResponse.json({ numero: data.numero, total });
}
