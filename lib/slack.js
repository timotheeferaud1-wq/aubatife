// Notifications Slack (serveur uniquement), façon commentaire de match.
//  - canal des ventes (SLACK_CANAL ou C0D0HU10LEL) : « BUUUUT ! » à chaque vente payée ;
//  - canal des actions chaudes (SLACK_CANAL_CHAUD) : panier, favori, nouvelle recrue, abonné… rien à faire ;
//  - canal des attentes (SLACK_CANAL_ATTENTES) : ce qui attend une réponse de l'atelier, et les rappels du matin.
// Deux réglages possibles dans Vercel (variables d'environnement) :
//  - SLACK_BOT_TOKEN (xoxb-…) : le message part dans SLACK_CANAL, par défaut le canal des ventes ;
//  - ou SLACK_WEBHOOK_URL (https://hooks.slack.com/…) : le message part dans le canal choisi à la création du webhook.
// Sans réglage, rien n'est envoyé. Une erreur Slack ne bloque jamais la commande.
import { SITE, detailCommande } from "@/lib/site";
import { envoyerPush } from "@/lib/push";

const CANAL_VENTES = "C0D0HU10LEL";
export const CANAUX = {
  ventes: () => process.env.SLACK_CANAL || CANAL_VENTES,
  chaud: () => process.env.SLACK_CANAL_CHAUD || "C0D0U36GGK0",
  attentes: () => process.env.SLACK_CANAL_ATTENTES || "C0D0QNQMFJ9",
};
const euros = (n) => Number(n || 0).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

export function messageVente(c) {
  const { livraison, total } = detailCommande(c);
  const client = [c.prenom, c.nom_famille].filter(Boolean).join(" ") || c.nom || c.email || "Client";
  const lieu = [c.code_postal, c.ville].filter(Boolean).join(" ");
  const pieces = (c.lignes || []).map((l) => `• ${l.quantite} × ${l.nom}${l.taille ? ` (${l.taille})` : ""} : ${euros(l.prix_unitaire * l.quantite)}`).join("\n");
  const titre = `⚽ BUUUUUT ! Nouvelle vente : ${euros(total)} (commande n° ${c.numero})`;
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
  return envoyerSlack("ventes", messageVente(commande));
}

// Envoie un message dans un des trois canaux, et en notification push aux appareils abonnés (lib/push.js).
// Ne lève jamais d'erreur ; le résultat renvoyé est celui de Slack.
export async function envoyerSlack(canal, message) {
  const [slack] = await Promise.all([posterSlack(canal, message), envoyerPush(canal, message)]);
  return slack;
}

async function posterSlack(canal, message) {
  const jeton = process.env.SLACK_BOT_TOKEN;
  const webhook = canal === "ventes" ? process.env.SLACK_WEBHOOK_URL : null;
  if (!jeton && !webhook) return { ok: false, erreur: "Slack n'est pas configuré (SLACK_BOT_TOKEN absent)." };
  if (typeof message === "string") message = { text: message, blocks: [{ type: "section", text: { type: "mrkdwn", text: message } }] };
  try {
    if (jeton) {
      const r = await fetch("https://slack.com/api/chat.postMessage", {
        method: "POST",
        signal: AbortSignal.timeout(5000),
        headers: { "Content-Type": "application/json; charset=utf-8", Authorization: `Bearer ${jeton}` },
        body: JSON.stringify({ channel: CANAUX[canal](), unfurl_links: false, unfurl_media: false, ...message }),
      });
      const rep = await r.json().catch(() => ({}));
      if (!rep.ok) { console.error(`[slack] envoi refusé (${canal}) :`, rep.error || r.status); return { ok: false, erreur: rep.error || String(r.status) }; }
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

// Actions de match ------------------------------------------------------------------

const qui = (k) => {
  if (!k) return null;
  const nom = [k.prenom, k.nom].filter(Boolean).join(" ");
  return nom ? `*${nom}* (${k.email})` : k.email ? `*${k.email}*` : null;
};
const lienProduit = (p, slug) => `<${SITE}/boutique/${slug}|${p ? `${p.nom} ${String(p.couleur_label || "").toLowerCase()}`.trim() : slug}>`;

async function produit(db, slug) {
  const { data } = await db.from("produits").select("nom, couleur_label, prix").eq("slug", slug).maybeSingle();
  return data;
}

export async function actionPanier(db, { slug, taille, quantite, client }) {
  const p = await produit(db, slug).catch(() => null);
  const qte = quantite > 1 ? `${quantite} × ` : "";
  return envoyerSlack("chaud",
    `🔥 *Attention chaaaaaud !* Ballon dans la surface : ${qte}${lienProduit(p, slug)}${taille ? ` (${taille})` : ""} ajouté au panier` +
    (client ? `\n👤 ${qui(client)}` : "\n👤 Visiteur anonyme") + (p ? ` · ${euros(p.prix)}` : ""));
}

export async function actionFavori(db, { slug, client }) {
  const p = await produit(db, slug).catch(() => null);
  return envoyerSlack("chaud", `❤️ *Frappe cadrée !* ${lienProduit(p, slug)} mis en favori` + (client ? ` par ${qui(client)}` : " par un visiteur anonyme"));
}

export function actionRecrue(client, source) {
  return envoyerSlack("chaud", `🆕 *Nouvelle recrue au club !* ${qui(client) || "Une nouvelle cliente"} vient de signer${source ? ` (${source})` : ""}.`);
}

export function actionAbonne({ email, prenom }, source) {
  return envoyerSlack("chaud", `📣 *Nouveau supporter en tribune !* ${prenom ? `*${prenom}* (${email})` : `*${email}*`} s'abonne à la lettre de l'atelier${source ? ` (${source})` : ""}.`);
}

export function attenteSurMesure(c) {
  const m = c.sur_mesure || {};
  const l = c.lignes?.[0] || {};
  return envoyerSlack("attentes",
    `🟨 *Ballon à jouer !* Demande sur mesure n° ${c.numero} de ${qui({ prenom: c.prenom, nom: c.nom_famille, email: c.email })}\n` +
    `${l.slug ? lienProduit({ nom: l.nom, couleur_label: "" }, l.slug) : l.nom || "Pièce"}${l.quantite > 1 ? ` × ${l.quantite}` : ""} · H ${m.hauteur} · poitrine ${m.poitrine}${m.longueur ? ` · long. ${m.longueur}` : ""} cm` +
    `${m.precision ? `\n« ${m.precision} »` : ""}\n👉 <${SITE}/admin|À valider dans l'admin> (rubrique Sur mesure)`);
}

export function attenteMessage(m) {
  return envoyerSlack("attentes",
    `📨 *Le banc t'appelle !* Message de ${qui({ prenom: m.nom, email: m.email })}${m.sujet ? ` · « ${m.sujet} »` : ""}\n>${String(m.message || "").slice(0, 400).replace(/\n/g, "\n>")}\n👉 Réponds simplement au mail reçu, puis coche-le dans <${SITE}/admin|l'admin>.`);
}
