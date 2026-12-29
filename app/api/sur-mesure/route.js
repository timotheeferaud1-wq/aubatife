import { NextResponse } from "next/server";
import { attenteSurMesure } from "@/lib/slack";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { normaliserEmail, emailValide, trouverOuCreerClient } from "@/lib/comptes";
import { PHOTOS_RETIREES } from "@/lib/catalogue";
import { FRAIS_PORT } from "@/lib/site";
import { cm, nouveauJeton, mailsDemande } from "@/lib/sur-mesure";

const texte = (v, max) => String(v ?? "").trim().slice(0, max);
const non = (erreur, status = 400) => NextResponse.json({ erreur }, { status });

// Demande sur mesure envoyée depuis la fiche produit : rien n'est payé ici.
// Elle arrive dans le tableau de bord (Sur mesure) « à valider » ; l'atelier fixe le prix et envoie le lien de paiement.
export async function POST(req) {
  const corps = await req.json().catch(() => ({}));
  const f = {
    slug: texte(corps.slug, 120),
    quantite: Math.min(10, Math.max(1, parseInt(corps.quantite, 10) || 1)),
    hauteur: cm(corps.hauteur, 40, 180),
    poitrine: cm(corps.poitrine, 30, 120),
    longueur: corps.longueur ? cm(corps.longueur, 5, 150) : null,
    precision: texte(corps.precision, 1000) || null,
    prenom: texte(corps.prenom, 80),
    nom: texte(corps.nom, 80),
    email: normaliserEmail(corps.email),
  };
  const manquant = [
    [!f.hauteur, "la hauteur de l'enfant (en cm)"], [!f.poitrine, "le tour de poitrine (en cm)"],
    [corps.longueur && !f.longueur, "une longueur valide (en cm)"],
    [!f.prenom, "ton prénom"], [!f.nom, "ton nom"], [!emailValide(f.email), "un e-mail valide"],
  ].filter(([manque]) => manque).map(([, l]) => l);
  if (manquant.length) return non(`Il manque ${manquant.join(", ")}.`);

  const db = supabaseAdmin();
  const { data: p, error: errProduit } = await db.from("produits")
    .select("slug, nom, couleur_label, prix, tailles, produit_images(url, role, ordre)").eq("slug", f.slug).eq("actif", true).maybeSingle();
  if (errProduit) return non(errProduit.message, 500);
  if (!p || (p.tailles || []).length < 2) return non("Cette pièce n'est pas disponible sur mesure.");

  // Garde-fou : pas plus de 3 demandes en attente pour une même adresse
  const { count } = await db.from("commandes").select("id", { count: "exact", head: true })
    .eq("email", f.email).in("statut", ["sur_mesure_a_valider", "sur_mesure_precision"]);
  if ((count || 0) >= 3) return non("Tu as déjà plusieurs demandes en cours : je te réponds très vite, promis !", 429);

  const imgs = (p.produit_images || []).filter((x) => !PHOTOS_RETIREES.includes(x.url));
  const image = [...imgs].sort((a, b) => (a.role !== "packshot") - (b.role !== "packshot") || a.ordre - b.ordre)[0]?.url || null;
  const prixBase = Number(p.prix);
  const compte = await trouverOuCreerClient(db, { email: f.email, prenom: f.prenom, nom: f.nom }).catch(() => null);

  const { data, error } = await db.from("commandes").insert({
    nom: `${f.prenom} ${f.nom}`, prenom: f.prenom, nom_famille: f.nom, email: f.email,
    adresse: "", // l'adresse est demandée au moment du paiement
    message: f.precision,
    lignes: [{ slug: p.slug, nom: `${p.nom} ${p.couleur_label.toLowerCase()}`, taille: "Sur mesure", quantite: f.quantite, prix_unitaire: prixBase, image }],
    total: Math.round((prixBase * f.quantite + FRAIS_PORT) * 100) / 100,
    statut: "sur_mesure_a_valider",
    sur_mesure: { hauteur: f.hauteur, poitrine: f.poitrine, longueur: f.longueur, precision: f.precision },
    jeton_paiement: nouveauJeton(),
    client_id: compte?.id || null,
  }).select("*").single();
  if (error) return non(error.message, 500);

  await Promise.allSettled([mailsDemande(data), attenteSurMesure(data)]);
  return NextResponse.json({ ok: true, numero: data.numero });
}
