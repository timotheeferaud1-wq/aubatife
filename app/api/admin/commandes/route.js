import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin } from "@/lib/admin";
import { envoyerModele, MODELES, TRANSPORTEURS, lienSuivi, dateLongue, paramsDemande } from "@/lib/email";

const non = (msg, status = 400) => NextResponse.json({ erreur: msg }, { status });
// payee = nouvelle commande payée · preparation = en cours de création · expediee · livree · annulee
// (nouvelle = ancienne demande sans paiement en ligne ; attente_paiement / abandonnee = gérées par Stripe)
const STATUTS = ["nouvelle", "payee", "preparation", "expediee", "livree", "annulee"];
const dateValide = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ""));
const texte = (v, max) => String(v ?? "").trim().slice(0, max);

// Toutes les commandes, les plus récentes d'abord
export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { data, error } = await supabaseAdmin().from("commandes").select("*").order("created_at", { ascending: false });
  if (error) return non(error.message, 500);
  return NextResponse.json({ commandes: data });
}

// Déplacer une commande d'une étape à l'autre, ou modifier ses dates / sa note.
// Garde-fous côté serveur : pas de passage « en livraison » sans numéro de suivi.
export async function PATCH(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const corps = await req.json().catch(() => ({}));
  const { id } = corps;
  if (!id) return non("Commande introuvable.");

  const db = supabaseAdmin();
  const { data: avant, error: errLecture } = await db.from("commandes").select("*").eq("id", id).single();
  if (errLecture) return non(errLecture.message, 500);

  const maj = {};
  if ("date_echeance" in corps) { if (!dateValide(corps.date_echeance)) return non("Date d'échéance invalide."); maj.date_echeance = corps.date_echeance; }
  if ("date_livraison_prevue" in corps) { if (!dateValide(corps.date_livraison_prevue)) return non("Date de livraison invalide."); maj.date_livraison_prevue = corps.date_livraison_prevue; }
  if ("note_atelier" in corps) maj.note_atelier = texte(corps.note_atelier, 2000) || null;

  const statut = corps.statut;
  const changeEtape = statut && statut !== avant.statut;
  if (statut && !STATUTS.includes(statut)) return non("Étape invalide.");

  if (changeEtape) {
    maj.statut = statut;
    const maintenant = new Date().toISOString();
    if (statut === "payee" && !avant.validee_le) maj.validee_le = maintenant;
    if (statut === "preparation" && !avant.preparation_le) maj.preparation_le = maintenant;
    if (statut === "livree") { maj.livree_le = maintenant; maj.avis_envoye_le = null; } // le mail d'avis part 5 jours après
    if (statut === "expediee") {
      const numero = texte(corps.numero_suivi, 60);
      if (numero.length < 6) return non("Le numéro de suivi est obligatoire pour passer la commande en livraison.");
      maj.numero_suivi = numero;
      maj.transporteur = TRANSPORTEURS[corps.transporteur] ? corps.transporteur : "colissimo";
      maj.expediee_le = maintenant;
    }
  }

  const { error } = await db.from("commandes").update(maj).eq("id", id);
  if (error) return non(error.message, 500);

  // Une demande refusée rend ses pièces au stock ; si on revient dessus, elles sont reprises.
  if (changeEtape) {
    const sens = statut === "annulee" ? -1 : avant.statut === "annulee" ? 1 : 0;
    if (sens) {
      await Promise.all((avant.lignes || []).map((l) =>
        db.rpc("decrementer_stock", { p_slug: l.slug, p_taille: l.taille, p_quantite: sens * l.quantite })));
    }
  }

  // Mails à la cliente : « ta pièce est en cours de création » et « ta commande est en route »
  let mail = null;
  if (changeEtape && ["preparation", "expediee"].includes(statut) && corps.envoyerMail !== false) {
    const apres = { ...avant, ...maj };
    const base = paramsDemande({ numero: apres.numero, client: apres, total: apres.total, lignes: apres.lignes || [], date: apres.created_at });
    const r = statut === "preparation"
      ? await envoyerModele({
        modele: MODELES.preparation(), a: apres.email, nomA: apres.nom,
        params: { ...base, ...(apres.date_echeance ? { date_expedition: dateLongue(apres.date_echeance) } : {}) },
      })
      : await envoyerModele({
        modele: MODELES.expedition(), a: apres.email, nomA: apres.nom,
        params: {
          ...base,
          numero_suivi: apres.numero_suivi,
          transporteur: TRANSPORTEURS[apres.transporteur]?.nom || "Transporteur",
          lien_suivi: lienSuivi(apres.transporteur, apres.numero_suivi),
          date_livraison: dateLongue(apres.date_livraison_prevue),
        },
      });
    mail = r.envoye ? "envoye" : "echec";
    if (r.envoye) await db.from("commandes").update({ [statut === "preparation" ? "mail_preparation_le" : "mail_expedition_le"]: new Date().toISOString() }).eq("id", id);
  }

  return NextResponse.json({ ok: true, commande: { ...avant, ...maj }, mail });
}
