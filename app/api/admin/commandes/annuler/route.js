import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin } from "@/lib/admin";
import { lirePaiement, rembourserPaiement } from "@/lib/stripe";
import { envoyerEmail, gabarit, titre, paragraphe, encadre, echapper, euros } from "@/lib/email";

export const dynamic = "force-dynamic";
const non = (msg, status = 400) => NextResponse.json({ erreur: msg }, { status });

// Refuser (la commande passe « Annulée ») ou supprimer une commande.
// Dans l'ordre : remboursement Stripe si demandé (on s'arrête s'il échoue), mail à la cliente, pièces remises en stock.
export async function POST(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const corps = await req.json().catch(() => ({}));
  const { id, action } = corps;
  if (!id || !["refuser", "supprimer"].includes(action)) return non("Demande invalide.");

  const db = supabaseAdmin();
  const { data: c, error } = await db.from("commandes").select("*").eq("id", id).single();
  if (error) return non(error.message, 500);

  // 1. Remboursement
  let rembourse = 0, refundId = null;
  const montant = Math.round(Number(corps.rembourser || 0) * 100);
  if (montant > 0) {
    if (!c.stripe_payment_intent) return non("Cette commande n'a pas été payée par Stripe : rien à rembourser.");
    try {
      const p = await lirePaiement(c.stripe_payment_intent);
      if (montant > p.restant) return non(`Le remboursement ne peut pas dépasser ${euros(p.restant / 100)} (montant payé encore remboursable).`);
      const r = await rembourserPaiement(c.stripe_payment_intent, montant);
      rembourse = montant / 100; refundId = r.id;
    } catch (e) {
      return non(`Le remboursement n'a pas pu être fait : ${e.message}. Rien n'a été changé.`, 502);
    }
  }

  // 2. Mail à la cliente
  let mail = null;
  const message = String(corps.message || "").trim().slice(0, 4000);
  if (corps.envoyerMail && message) {
    const prenom = c.prenom || String(c.nom || "").split(" ")[0];
    const html = gabarit(
      titre(`Votre commande n° ${c.numero}`)
      + message.split(/\n{2,}/).map((p) => paragraphe(echapper(p).replace(/\n/g, "<br>"))).join("")
      + (rembourse ? encadre(`Un remboursement de <strong>${euros(rembourse)}</strong> a été fait sur la carte utilisée pour la commande. Il apparaîtra sur votre compte d'ici 5 à 10 jours.`) : ""),
      { apercu: `Au sujet de votre commande n° ${c.numero}` },
    );
    const r = await envoyerEmail({ a: c.email, nomA: c.nom || prenom, sujet: `Votre commande Aubatifé n° ${c.numero}`, html });
    mail = r.envoye ? "envoye" : "echec";
  }

  // 3. Stock : les pièces reviennent, sauf si c'est déjà fait (commande annulée ou paiement abandonné)
  if (!["annulee", "abandonnee"].includes(c.statut)) {
    await Promise.all((c.lignes || []).map((l) =>
      db.rpc("decrementer_stock", { p_slug: l.slug, p_taille: l.taille, p_quantite: -l.quantite })));
  }

  // 4. Refus ou suppression
  if (action === "supprimer") {
    const { error: e } = await db.from("commandes").delete().eq("id", id);
    if (e) return non(`Commande non supprimée : ${e.message}`, 500);
    return NextResponse.json({ ok: true, supprimee: true, mail, rembourse });
  }
  const maintenant = new Date().toISOString();
  const maj = {
    statut: "annulee", annulee_le: maintenant,
    motif_annulation: String(corps.motif || "").trim().slice(0, 500) || null,
    ...(mail === "envoye" ? { mail_annulation_le: maintenant } : {}),
    ...(rembourse ? { rembourse_montant: Number(c.rembourse_montant || 0) + rembourse, rembourse_le: maintenant, stripe_refund_id: refundId } : {}),
  };
  const { error: e } = await db.from("commandes").update(maj).eq("id", id);
  if (e) return non(e.message, 500);
  return NextResponse.json({ ok: true, commande: { ...c, ...maj }, mail, rembourse });
}
