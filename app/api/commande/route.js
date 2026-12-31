import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { SITE_URL } from "@/lib/email";
import { envoyerMailsCommande } from "@/lib/commandes";
import { stripeActif, creerSessionPaiement } from "@/lib/stripe";
import { normaliserEmail, emailValide, trouverOuCreerClient, clientConnecte } from "@/lib/comptes";
import { PHOTOS_RETIREES } from "@/lib/catalogue";
import { FRAIS_PORT } from "@/lib/site";
import { indiceFoulardOffert } from "@/lib/offre";

const texte = (v, max) => String(v ?? "").trim().slice(0, max);
const plusJours = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

export async function POST(req) {
  const corps = await req.json().catch(() => ({}));
  const f = {
    prenom: texte(corps.prenom, 80),
    nom: texte(corps.nom, 80),
    email: normaliserEmail(corps.email),
    telephone: texte(corps.telephone, 30),
    adresse_rue: texte(corps.adresse_rue, 200),
    adresse_complement: texte(corps.adresse_complement, 200) || null,
    code_postal: texte(corps.code_postal, 10),
    ville: texte(corps.ville, 100),
    message: texte(corps.message, 2000) || null,
  };
  const manquant = [
    [!f.prenom, "ton prénom"], [!f.nom, "ton nom"], [!emailValide(f.email), "un e-mail valide"],
    [f.telephone && f.telephone.replace(/\D/g, "").length < 10, "un numéro de téléphone complet (10 chiffres)"],
    [!f.adresse_rue, "le numéro et la rue"], [!/^\d{5}$/.test(f.code_postal), "un code postal à 5 chiffres"], [!f.ville, "la ville"],
  ].filter(([manque]) => manque).map(([, libelle]) => libelle);
  if (manquant.length) return NextResponse.json({ erreur: `Il manque ${manquant.join(", ")}.` }, { status: 400 });

  // Champs historiques (nom complet, adresse sur plusieurs lignes) gardés pour les mails et le tableau de bord
  const client = {
    ...f,
    nom: `${f.prenom} ${f.nom}`,
    nom_famille: f.nom,
    adresse: [f.adresse_rue, f.adresse_complement, `${f.code_postal} ${f.ville}`].filter(Boolean).join("\n"),
  };

  const demandees = Array.isArray(corps.lignes) ? corps.lignes.slice(0, 50) : [];
  if (!demandees.length) return NextResponse.json({ erreur: "Ton panier est vide." }, { status: 400 });

  const db = supabaseAdmin();

  // Les prix sont relus dans la base : le navigateur ne décide jamais du montant.
  const slugs = [...new Set(demandees.map((l) => String(l.slug)))];
  const { data: produits, error: errProduits } = await db
    .from("produits").select("slug, nom, couleur_label, prix, categorie_id, tailles, stock, sur_commande, produit_images(url, role, ordre)").in("slug", slugs).eq("actif", true);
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

  // Foulard offert dès 2 autres pièces : une unité passe à 0 €, sur sa propre ligne
  const iOffert = indiceFoulardOffert(lignes.map((l) => ({
    categorie: produits.find((p) => p.slug === l.slug).categorie_id, prix: l.prix_unitaire, quantite: l.quantite,
  })));
  if (iOffert >= 0) {
    const l = lignes[iOffert];
    lignes.splice(iOffert, 1, ...(l.quantite > 1 ? [{ ...l, quantite: l.quantite - 1 }] : []), { ...l, nom: `${l.nom} (offert)`, quantite: 1, prix_unitaire: 0 });
  }

  const sousTotal = lignes.reduce((s, l) => s + l.prix_unitaire * l.quantite, 0);
  // Livraison ajoutée à chaque commande ; le total enregistré l'inclut (le détail se recalcule depuis les lignes)
  const total = Math.round((sousTotal + FRAIS_PORT) * 100) / 100;
  // Compte client : celui de la session, sinon celui de l'e-mail (créé s'il n'existe pas)
  const connecte = await clientConnecte(db).catch(() => null);
  const compte = connecte && connecte.email === client.email
    ? { id: connecte.id, nouveau: false, active: true }
    : await trouverOuCreerClient(db, { ...f }).catch(() => null);

  // Vignette de chaque pièce (photo produit en priorité), pour les mails et la page de paiement
  const imageDe = (slug) => {
    const imgs = (produits.find((p) => p.slug === slug)?.produit_images || []).filter((x) => !PHOTOS_RETIREES.includes(x.url));
    return [...imgs].sort((a, b) => (a.role !== "packshot") - (b.role !== "packshot") || a.ordre - b.ordre)[0]?.url || null;
  };
  const lignesImg = lignes.map((l) => ({ ...l, image: imageDe(l.slug) }));
  const paiementEnLigne = stripeActif();

  const { data, error } = await db.from("commandes").insert({
    ...client, lignes: lignesImg, total, client_id: compte?.id || null,
    // Payée en ligne : en attente du paiement jusqu'au retour de Stripe. Sinon : demande à valider par l'atelier.
    ...(paiementEnLigne ? { statut: "attente_paiement", mode_paiement: "stripe" } : {}),
    date_echeance: plusJours(7), date_livraison_prevue: plusJours(14),
  }).select("*").single();
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });

  // Le stock des tailles suivies diminue (rendu si le paiement n'aboutit pas)
  await Promise.all(lignes.map((l) => db.rpc("decrementer_stock", { p_slug: l.slug, p_taille: l.taille, p_quantite: l.quantite })));

  if (paiementEnLigne) {
    const origine = req.headers.get("origin") || SITE_URL();
    const absolue = (url) => (!url ? null : /^https?:\/\//.test(url) ? url : `${SITE_URL()}${url.startsWith("/") ? "" : "/"}${url}`);
    try {
      const session = await creerSessionPaiement({
        mode: "payment",
        locale: "fr",
        currency: "eur",
        customer_email: client.email,
        client_reference_id: data.id,
        metadata: { commande_id: data.id, numero: data.numero },
        payment_intent_data: { description: `Commande Aubatifé n° ${data.numero}`, metadata: { commande_id: data.id, numero: data.numero } },
        line_items: lignesImg.map((l) => ({
          quantity: l.quantite,
          price_data: {
            currency: "eur",
            unit_amount: Math.round(l.prix_unitaire * 100),
            product_data: { name: `${l.nom} · ${l.taille}`, ...(absolue(l.image) ? { images: [absolue(l.image)] } : {}) },
          },
        })),
        shipping_options: [{
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: "Livraison en France",
            fixed_amount: { amount: Math.round(FRAIS_PORT * 100), currency: "eur" },
          },
        }],
        expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // la commande se libère après 1 h sans paiement
        success_url: `${origine}/panier/merci?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origine}/panier?paiement=annule`,
      });
      await db.from("commandes").update({ stripe_session_id: session.id }).eq("id", data.id);
      return NextResponse.json({ url: session.url, numero: data.numero });
    } catch (e) {
      // Paiement impossible à ouvrir : la commande est mise de côté et le stock rendu
      await db.from("commandes").update({ statut: "abandonnee" }).eq("id", data.id);
      await Promise.all(lignes.map((l) => db.rpc("decrementer_stock", { p_slug: l.slug, p_taille: l.taille, p_quantite: -l.quantite })));
      console.error("[stripe] session non créée :", e.message);
      return NextResponse.json({ erreur: "Le paiement n'a pas pu s'ouvrir. Réessaie dans un instant, ou écris-moi à contact@aubatife.fr." }, { status: 502 });
    }
  }

  await envoyerMailsCommande(data);

  return NextResponse.json({ numero: data.numero, total, compte: compte ? { nouveau: compte.nouveau, active: compte.active } : null, email: client.email });
}
