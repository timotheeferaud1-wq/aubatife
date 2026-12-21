import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin } from "@/lib/admin";
import { FRAIS_PORT } from "@/lib/site";
import { mailValidation, mailPrecision, mailRefus } from "@/lib/sur-mesure";
import { envoyerMailsCommande } from "@/lib/commandes";

const non = (erreur, status = 400) => NextResponse.json({ erreur }, { status });
const texte = (v, max) => String(v ?? "").trim().slice(0, max);
const plusJours = (n) => new Date(Date.now() + n * 864e5).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

// Actions de l'atelier sur une demande sur mesure :
// valider (avec le prix : lien de paiement envoyé) · precision · refuser · relancer · payee (paiement reçu hors Stripe)
export async function PATCH(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const corps = await req.json().catch(() => ({}));
  const db = supabaseAdmin();
  const { data: c, error } = await db.from("commandes").select("*").eq("id", corps.id).maybeSingle();
  if (error) return non(error.message, 500);
  if (!c || !c.sur_mesure) return non("Demande sur mesure introuvable.", 404);

  const message = texte(corps.message, 1000) || null;
  const maintenant = new Date().toISOString();
  const enAttente = ["sur_mesure_a_valider", "sur_mesure_precision"].includes(c.statut);
  let maj = {}, mail = null;

  switch (corps.action) {
    case "valider": {
      if (!enAttente) return non("Cette demande n'est plus à valider.");
      const prix = Math.round(Number(String(corps.prix ?? "").replace(",", ".")) * 100) / 100;
      if (!Number.isFinite(prix) || prix <= 0 || prix > 2000) return non("Indique un prix valide.");
      const lignes = (c.lignes || []).map((l) => ({ ...l, prix_unitaire: prix }));
      const sousTotal = lignes.reduce((s, l) => s + l.prix_unitaire * l.quantite, 0);
      maj = {
        statut: "attente_paiement", mode_paiement: "stripe", lignes,
        total: Math.round((sousTotal + FRAIS_PORT) * 100) / 100,
        sur_mesure_validee_le: maintenant, sur_mesure_message: message,
      };
      mail = (x) => mailValidation(x, message);
      break;
    }
    case "precision":
      if (!enAttente) return non("Cette demande n'est plus à valider.");
      maj = { statut: "sur_mesure_precision", sur_mesure_message: message };
      mail = (x) => mailPrecision(x, message);
      break;
    case "refuser":
      if (!enAttente && c.statut !== "attente_paiement") return non("Cette demande ne peut plus être refusée ici.");
      maj = { statut: "sur_mesure_refusee", annulee_le: maintenant, motif_annulation: message, sur_mesure_message: message };
      mail = (x) => mailRefus(x, message);
      break;
    case "relancer":
      if (c.statut !== "attente_paiement") return non("Cette demande n'attend pas de paiement.");
      mail = (x) => mailValidation(x, x.sur_mesure_message);
      break;
    case "payee":
      // Paiement reçu autrement (virement…) : la commande part dans le kanban, nouvelles commandes
      if (c.statut !== "attente_paiement") return non("Cette demande n'attend pas de paiement.");
      if (!c.adresse_rue) return non("Il manque l'adresse de livraison : la cliente la saisit sur la page de paiement.");
      maj = { statut: "payee", mode_paiement: "manuel", payee_le: maintenant, validee_le: maintenant, date_echeance: plusJours(7), date_livraison_prevue: plusJours(10) };
      mail = (x) => envoyerMailsCommande(x).then(() => ({ envoye: true }));
      break;
    default:
      return non("Action inconnue.");
  }

  let apres = c;
  if (Object.keys(maj).length) {
    const { data, error: errMaj } = await db.from("commandes").update(maj).eq("id", c.id).eq("statut", c.statut).select("*").maybeSingle();
    if (errMaj) return non(errMaj.message, 500);
    if (!data) return non("La demande vient de changer : recharge la page.", 409);
    apres = data;
  }
  const envoi = mail && corps.envoyerMail !== false ? await mail(apres).catch(() => ({ envoye: false })) : null;
  return NextResponse.json({ commande: apres, mailEnvoye: envoi ? envoi.envoye : null });
}
