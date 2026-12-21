import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { SITE_URL } from "@/lib/email";
import { stripeActif, creerSessionPaiement } from "@/lib/stripe";
import { trouverOuCreerClient } from "@/lib/comptes";
import { FRAIS_PORT } from "@/lib/site";
import { jetonValide, texteMesures } from "@/lib/sur-mesure";

const texte = (v, max) => String(v ?? "").trim().slice(0, max);
const non = (erreur, status = 400) => NextResponse.json({ erreur }, { status });

// Lien privé d'une pièce sur mesure validée : la cliente donne son adresse puis part payer sur Stripe.
// Le prix vient de la base (fixé par l'atelier), jamais du navigateur.
export async function POST(req) {
  const corps = await req.json().catch(() => ({}));
  if (!jetonValide(corps.jeton)) return non("Lien de paiement invalide.", 404);
  if (!stripeActif()) return non("Le paiement en ligne est indisponible pour le moment. Écris-moi à contact@aubatife.fr.", 503);

  const f = {
    prenom: texte(corps.prenom, 80), nom: texte(corps.nom, 80), telephone: texte(corps.telephone, 30),
    adresse_rue: texte(corps.adresse_rue, 200), adresse_complement: texte(corps.adresse_complement, 200) || null,
    code_postal: texte(corps.code_postal, 10), ville: texte(corps.ville, 100),
  };
  const manquant = [
    [!f.prenom, "ton prénom"], [!f.nom, "ton nom"],
    [f.telephone && f.telephone.replace(/\D/g, "").length < 10, "un numéro de téléphone complet (10 chiffres)"],
    [!f.adresse_rue, "le numéro et la rue"], [!/^\d{5}$/.test(f.code_postal), "un code postal à 5 chiffres"], [!f.ville, "la ville"],
  ].filter(([m]) => m).map(([, l]) => l);
  if (manquant.length) return non(`Il manque ${manquant.join(", ")}.`);

  const db = supabaseAdmin();
  const { data: c, error } = await db.from("commandes").select("*").eq("jeton_paiement", corps.jeton).maybeSingle();
  if (error) return non(error.message, 500);
  if (!c) return non("Lien de paiement introuvable.", 404);
  if (c.statut !== "attente_paiement") return non("Ce lien n'attend plus de paiement.", 409);

  const adresse = [f.adresse_rue, f.adresse_complement, `${f.code_postal} ${f.ville}`].filter(Boolean).join("\n");
  await db.from("commandes").update({ ...f, nom: `${f.prenom} ${f.nom}`, nom_famille: f.nom, adresse }).eq("id", c.id);
  await trouverOuCreerClient(db, { ...f, email: c.email }).catch(() => null);

  const origine = SITE_URL();
  const absolue = (url) => (!url ? null : /^https?:\/\//.test(url) ? url : `${origine}${url.startsWith("/") ? "" : "/"}${url}`);
  try {
    const session = await creerSessionPaiement({
      mode: "payment", locale: "fr", currency: "eur",
      customer_email: c.email,
      client_reference_id: c.id,
      metadata: { commande_id: c.id, numero: c.numero, sur_mesure: "oui" },
      payment_intent_data: { description: `Commande Aubatifé n° ${c.numero} (sur mesure)`, metadata: { commande_id: c.id, numero: c.numero } },
      line_items: (c.lignes || []).map((l) => ({
        quantity: l.quantite,
        price_data: {
          currency: "eur",
          unit_amount: Math.round(Number(l.prix_unitaire) * 100),
          product_data: {
            name: `${l.nom} · sur mesure pour ${f.prenom}`,
            description: texteMesures(c.sur_mesure),
            ...(absolue(l.image) ? { images: [absolue(l.image)] } : {}),
          },
        },
      })),
      shipping_options: [{
        shipping_rate_data: { type: "fixed_amount", display_name: "Livraison en France", fixed_amount: { amount: Math.round(FRAIS_PORT * 100), currency: "eur" } },
      }],
      expires_at: Math.floor(Date.now() / 1000) + 60 * 60,
      success_url: `${origine}/sur-mesure/${c.jeton_paiement}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origine}/sur-mesure/${c.jeton_paiement}`,
    });
    await db.from("commandes").update({ stripe_session_id: session.id }).eq("id", c.id);
    return NextResponse.json({ url: session.url });
  } catch (e) {
    console.error("[stripe] session sur mesure non créée :", e.message);
    return non("Le paiement n'a pas pu s'ouvrir. Réessaie dans un instant, ou écris-moi à contact@aubatife.fr.", 502);
  }
}
