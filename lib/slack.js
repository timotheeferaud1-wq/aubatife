// Notification Slack à chaque vente (serveur uniquement).
// Deux réglages possibles dans Vercel (variables d'environnement) :
//  - SLACK_BOT_TOKEN (xoxb-…) : le message part dans SLACK_CANAL, par défaut le canal des ventes ;
//  - ou SLACK_WEBHOOK_URL (https://hooks.slack.com/…) : le message part dans le canal choisi à la création du webhook.
// Sans réglage, rien n'est envoyé. Une erreur Slack ne bloque jamais la commande.
import { SITE, detailCommande } from "@/lib/site";

const CANAL_VENTES = "C0D0HU10LEL";
const euros = (n) => Number(n || 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

export function messageVente(c) {
  const { livraison, total } = detailCommande(c);
  const client = [c.prenom, c.nom_famille].filter(Boolean).join(" ") || c.nom || c.email || "Client";
  const lieu = [c.code_postal, c.ville].filter(Boolean).join(" ");
  const pieces = (c.lignes || []).map((l) => `• ${l.quantite} × ${l.nom}${l.taille ? ` (${l.taille})` : ""} : ${euros(l.prix_unitaire * l.quantite)}`).join("\n");
  const titre = `🛍️ Nouvelle vente : ${euros(total)} (commande n° ${c.numero})`;
  return {
    text: titre,
    blocks: [
      { type: "section", text: { type: "mrkdwn", text: `*${titre}*\n${client}${lieu ? ` · ${lieu}` : ""}` } },
      { type: "section", text: { type: "mrkdwn", text: `${pieces || "_Détail indisponible_"}\nLivraison : ${livraison > 0 ? euros(livraison) : "offerte"}` } },
      { type: "context", elements: [{ type: "mrkdwn", text: `<${SITE}/admin|Ouvrir l'admin> · à expédier avant le ${c.date_echeance ? new Date(c.date_echeance).toLocaleDateString("fr-FR") : "?"}` }] },
    ],
  };
}

export async function notifierVente(commande) {
  const jeton = process.env.SLACK_BOT_TOKEN;
  const webhook = process.env.SLACK_WEBHOOK_URL;
  if (!jeton && !webhook) return { ok: false, erreur: "Slack n'est pas configuré (SLACK_BOT_TOKEN absent)." };
  const message = messageVente(commande);
  try {
    if (jeton) {
      const r = await fetch("https://slack.com/api/chat.postMessage", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8", Authorization: `Bearer ${jeton}` },
        body: JSON.stringify({ channel: process.env.SLACK_CANAL || CANAL_VENTES, unfurl_links: false, ...message }),
      });
      const rep = await r.json().catch(() => ({}));
      if (!rep.ok) { console.error("[slack] envoi refusé :", rep.error || r.status); return { ok: false, erreur: rep.error || String(r.status) }; }
    } else {
      const r = await fetch(webhook, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(message) });
      if (!r.ok) { console.error("[slack] webhook refusé :", r.status); return { ok: false, erreur: String(r.status) }; }
    }
  } catch (e) {
    console.error("[slack] envoi impossible :", e.message);
    return { ok: false, erreur: e.message };
  }
  return { ok: true };
}
