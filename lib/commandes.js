// Suite d'une commande payée en ligne (serveur uniquement) : appelée par le webhook Stripe
// et, en secours, par la page de remerciement. Chaque étape ne s'applique qu'une fois.
import { envoyerModele, paramsDemande, MODELES, EMAIL_ATELIER } from "@/lib/email";
import { notifierVente } from "@/lib/slack";

const plusJours = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

// Mails Brevo : une alerte pour l'atelier (modèle 2), un récapitulatif pour la cliente (modèle 1).
// Un mail qui échoue ne bloque jamais la commande : elle est déjà dans le tableau de bord.
export async function envoyerMailsCommande(commande) {
  const params = paramsDemande({ numero: commande.numero, client: commande, total: commande.total, lignes: commande.lignes || [], date: commande.created_at });
  await Promise.allSettled([
    envoyerModele({ modele: MODELES.alerteAtelier(), a: EMAIL_ATELIER(), params, repondreA: { email: commande.email, name: commande.nom } }),
    envoyerModele({ modele: MODELES.recapClient(), a: commande.email, nomA: commande.nom, params }),
  ]);
}

// Session Stripe payée : la commande passe « en réalisation » et les mails partent.
export async function marquerPayee(db, session) {
  const id = session.client_reference_id || session.metadata?.commande_id;
  if (!id || session.payment_status !== "paid") return null;
  const maintenant = new Date().toISOString();
  const { data, error } = await db.from("commandes").update({
    statut: "payee",
    payee_le: maintenant,
    validee_le: maintenant,
    stripe_session_id: session.id,
    stripe_payment_intent: typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id || null,
    date_echeance: plusJours(7),
    date_livraison_prevue: plusJours(10),
  }).eq("id", id).eq("statut", "attente_paiement").select("*");
  if (error) throw new Error(error.message);
  const commande = data?.[0];
  if (commande) await Promise.all([envoyerMailsCommande(commande), notifierVente(commande)]); // seulement la première fois
  return commande || null;
}

// Paiement abandonné (session expirée) ou refusé : la commande est mise de côté et ses pièces reviennent au stock.
export async function abandonner(db, session) {
  const id = session.client_reference_id || session.metadata?.commande_id;
  if (!id) return null;
  // Une pièce sur mesure validée garde son lien de paiement : la cliente peut réessayer plus tard
  const { data, error } = await db.from("commandes").update({ statut: "abandonnee" })
    .eq("id", id).eq("statut", "attente_paiement").is("sur_mesure", null).select("id, lignes");
  if (error) throw new Error(error.message);
  const commande = data?.[0];
  if (commande) {
    await Promise.all((commande.lignes || []).map((l) =>
      db.rpc("decrementer_stock", { p_slug: l.slug, p_taille: l.taille, p_quantite: -l.quantite })));
  }
  return commande || null;
}
