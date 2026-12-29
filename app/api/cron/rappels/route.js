import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { envoyerSlack } from "@/lib/slack";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

// Lancé chaque matin par Vercel (vercel.json › crons) : le point du matin dans le canal des attentes,
// avec tout ce qui attend l'atelier. Rien n'est envoyé si tout est à jour.
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ erreur: "Non autorisé." }, { status: 401 });
  }
  const db = supabaseAdmin();
  const maintenant = Date.now();
  const depuis = (iso) => Math.floor((maintenant - new Date(iso).getTime()) / 864e5);
  const jours = (n) => (n <= 0 ? "aujourd'hui" : n === 1 ? "depuis hier" : `depuis ${n} jours`);
  const date = (iso) => new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" });
  const nom = (c) => [c.prenom, c.nom_famille].filter(Boolean).join(" ") || c.nom || c.email;
  const piece = (c) => (c.lignes || []).map((l) => `${l.nom}${l.taille ? ` (${l.taille})` : ""}`).join(", ");
  const aujourdhui = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });

  const [{ data: commandes, error }, { data: messages }] = await Promise.all([
    db.from("commandes").select("*").eq("est_test", false)
      .in("statut", ["sur_mesure_a_valider", "sur_mesure_precision", "attente_paiement", "payee", "preparation"]),
    db.from("messages").select("nom, email, sujet, created_at, traite").eq("traite", false),
  ]);
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });

  const lignes = [];
  for (const c of commandes || []) {
    if (c.statut === "sur_mesure_a_valider" && depuis(c.created_at) >= 1)
      lignes.push(`⏱️ *Arrêt de jeu !* La demande sur mesure n° ${c.numero} de *${nom(c)}* attend ta réponse ${jours(depuis(c.created_at))} : ${piece(c)}.`);
    if (c.statut === "sur_mesure_precision" && depuis(c.created_at) >= 3)
      lignes.push(`🔁 *Ballon en attente :* tu as demandé une précision à *${nom(c)}* (sur mesure n° ${c.numero}). Si elle a répondu, valide sa demande.`);
    if (c.statut === "attente_paiement" && c.sur_mesure && c.sur_mesure_validee_le && depuis(c.sur_mesure_validee_le) >= 2)
      lignes.push(`🥅 *Occasion manquée ?* *${nom(c)}* (${c.email}) n'a pas encore payé sa pièce sur mesure n° ${c.numero}, validée ${jours(depuis(c.sur_mesure_validee_le))}. Un petit mot de relance ?`);
    if (c.statut === "payee" && depuis(c.payee_le || c.created_at) >= 1)
      lignes.push(`🏃 *Contre-attaque à lancer :* la commande n° ${c.numero} de *${nom(c)}* est payée ${jours(depuis(c.payee_le || c.created_at))}, mais pas encore en création.`);
    if (["payee", "preparation"].includes(c.statut) && c.date_livraison_prevue && c.date_livraison_prevue < aujourdhui)
      lignes.push(`🟨 *Carton jaune :* la commande n° ${c.numero} de *${nom(c)}* devait partir ${date(c.date_livraison_prevue)}. Passe-la en « Expédiée » dès que le colis part, ou préviens la cliente.`);
    else if (["payee", "preparation"].includes(c.statut) && c.date_livraison_prevue === aujourdhui)
      lignes.push(`📦 *Coup d'envoi aujourd'hui :* la commande n° ${c.numero} de *${nom(c)}* doit partir aujourd'hui (${piece(c)}).`);
  }
  for (const m of messages || []) if (depuis(m.created_at) >= 1)
    lignes.push(`📨 *Le banc t'appelle :* le message de *${m.nom}* (${m.email})${m.sujet ? ` « ${m.sujet} »` : ""} attend ta réponse ${jours(depuis(m.created_at))}.`);

  if (!lignes.length) return NextResponse.json({ ok: true, rappels: 0 });
  const r = await envoyerSlack("attentes", {
    text: `📋 Le point du matin : ${lignes.length} chose${lignes.length > 1 ? "s" : ""} t'attend${lignes.length > 1 ? "ent" : ""}`,
    blocks: [
      { type: "header", text: { type: "plain_text", text: `📋 Le point du matin : ${lignes.length} action${lignes.length > 1 ? "s" : ""} en attente` } },
      ...lignes.map((t) => ({ type: "section", text: { type: "mrkdwn", text: t } })),
      { type: "context", elements: [{ type: "mrkdwn", text: `<${SITE}/admin|Ouvrir l'admin>` }] },
    ],
  });
  return NextResponse.json({ ok: r.ok, rappels: lignes.length, erreur: r.erreur });
}
