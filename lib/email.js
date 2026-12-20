// Envoi d'e-mails par l'API de Brevo (serveur uniquement).
import { detailCommande } from "./site.js";
// Variables Vercel : BREVO_API_KEY (obligatoire pour envoyer), EMAIL_ATELIER, BREVO_EXPEDITEUR et SITE_URL (facultatives).
// Sans clé Brevo, rien n'est envoyé : la demande est quand même enregistrée et visible dans /admin.

export const EMAIL_ATELIER = () => process.env.EMAIL_ATELIER || "contact@aubatife.fr";
// Adresse d'envoi validée dans Brevo (Expéditeurs). Passer à contact@aubatife.fr (variable BREVO_EXPEDITEUR)
// une fois cette adresse ajoutée et validée dans Brevo ; les réponses vont de toute façon à EMAIL_ATELIER.
const EXPEDITEUR = () => process.env.BREVO_EXPEDITEUR || "contact@aubatife.fr";
export const SITE_URL = () => (process.env.SITE_URL || "https://www.aubatife.fr").replace(/\/$/, "");
const NOM_BOUTIQUE = "Aubatifé";

// Copie cachée de chaque mail envoyé, pour suivre ce qui part (variable Vercel EMAIL_COPIE_CACHEE pour changer d'adresse, vide pour couper).
const COPIE_CACHEE = () => (process.env.EMAIL_COPIE_CACHEE ?? "timothee.feraud@icloud.com").trim();
const bcc = (a) => {
  const copie = COPIE_CACHEE();
  return copie && copie.toLowerCase() !== String(a).toLowerCase() ? { bcc: [{ email: copie }] } : {};
};

// Copies visibles (cc) de chaque mail envoyé : contact@aubatife.fr et mlferaud@wanadoo.fr
// (variable Vercel EMAIL_COPIE, adresses séparées par des virgules, pour changer ; vide pour couper).
// Une adresse n'est pas mise en cc quand le mail lui est déjà adressé.
const COPIES_VISIBLES = () => (process.env.EMAIL_COPIE ?? "contact@aubatife.fr,mlferaud@wanadoo.fr")
  .split(",").map((x) => x.trim()).filter(Boolean);
const cc = (a) => {
  const dest = String(a).toLowerCase();
  const copies = [...new Set(COPIES_VISIBLES().map((x) => x.toLowerCase()))].filter((x) => x !== dest);
  return copies.length ? { cc: copies.map((email) => (email === "contact@aubatife.fr" ? { email, name: NOM_BOUTIQUE } : { email })) } : {};
};

// Charte du site (app/globals.css)
const C = { fond: "#f5f5f3", roseTexte: "#6b6b6b", roseTitre: "#6b6b6b", creme: "#ffffff", encre: "#1f1f1f", gris: "#6b6b6b", sable: "#e6e6e6", accent: "#a3305b", or: "#6b6b6b", blanc: "#fafafa" };
// Polices simples, lisibles partout
const TITRE = "Arial,Helvetica,sans-serif";
const TEXTE = "Arial,Helvetica,sans-serif";
const MANUSCRIT = "Arial,Helvetica,sans-serif";

export const echapper = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const euros = (n) => Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const absolue = (url) => (!url ? "" : /^https?:\/\//.test(url) ? url : `${SITE_URL()}${url.startsWith("/") ? "" : "/"}${url}`);

export async function envoyerEmail({ a, nomA, sujet, html, repondreA, copie = true }) {
  const cle = process.env.BREVO_API_KEY;
  if (!cle) {
    console.warn(`[email] BREVO_API_KEY absente : e-mail « ${sujet} » non envoyé.`);
    return { envoye: false };
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cle, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: NOM_BOUTIQUE, email: EXPEDITEUR() },
      to: [{ email: a, ...(nomA ? { name: nomA } : {}) }],
      ...cc(a),
      ...(copie ? bcc(a) : {}),
      ...(repondreA ? { replyTo: repondreA } : {}),
      ...(repondreA ? {} : { replyTo: { email: EMAIL_ATELIER(), name: NOM_BOUTIQUE } }),
      subject: sujet,
      htmlContent: html,
    }),
  });
  if (!res.ok) {
    console.error(`[email] Brevo a refusé « ${sujet} » :`, res.status, await res.text().catch(() => ""));
    return { envoye: false };
  }
  return { envoye: true };
}

// Envoi d'un modèle transactionnel Brevo (textes modifiables dans Brevo › Modèles).
// Modèles : 1 = confirmation de commande, 2 = alerte atelier, 3 = code, 4 = expédition, 5 = bienvenue newsletter,
// puis (15/12/2026) préparation « en cours de création » et avis 5 jours après la livraison.
// Leur HTML vient de emails/generer.py (version sobre, refaite le 15/12/2026).
export const MODELES = {
  recapClient: () => Number(process.env.BREVO_MODELE_RECAP || 1),
  alerteAtelier: () => Number(process.env.BREVO_MODELE_ALERTE || 2),
  code: () => Number(process.env.BREVO_MODELE_CODE || 3),
  expedition: () => Number(process.env.BREVO_MODELE_EXPEDITION || 4),
  bienvenue: () => Number(process.env.BREVO_MODELE_BIENVENUE || 5),
  preparation: () => Number(process.env.BREVO_MODELE_PREPARATION || 6),
  avis: () => Number(process.env.BREVO_MODELE_AVIS || 7),
};

// Transporteurs proposés au moment de l'expédition, et lien de suivi pour la cliente
export const TRANSPORTEURS = {
  colissimo: { nom: "Colissimo", lien: (n) => `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(n)}` },
  lettre_suivie: { nom: "La Poste (lettre suivie)", lien: (n) => `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(n)}` },
  mondial_relay: { nom: "Mondial Relay", lien: (n) => `https://www.mondialrelay.fr/suivi-de-colis/?NumeroExpedition=${encodeURIComponent(n)}` },
  autre: { nom: "Transporteur", lien: () => "" },
};
export const lienSuivi = (transporteur, numero) => (TRANSPORTEURS[transporteur] || TRANSPORTEURS.autre).lien(numero);
export const dateLongue = (d) => (d ? new Date(`${String(d).slice(0, 10)}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Paris" }) : "");

export async function envoyerModele({ modele, a, nomA, params, repondreA, copie = true }) {
  const cle = process.env.BREVO_API_KEY;
  if (!cle) {
    console.warn(`[email] BREVO_API_KEY absente : modèle Brevo ${modele} non envoyé.`);
    return { envoye: false };
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cle, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      templateId: modele,
      to: [{ email: a, ...(nomA ? { name: nomA } : {}) }],
      ...cc(a),
      ...(copie ? bcc(a) : {}),
      ...(repondreA ? { replyTo: repondreA } : {}),
      ...(repondreA ? {} : { replyTo: { email: EMAIL_ATELIER(), name: NOM_BOUTIQUE } }),
      params,
    }),
  });
  if (!res.ok) {
    console.error(`[email] Brevo a refusé le modèle ${modele} :`, res.status, await res.text().catch(() => ""));
    return { envoye: false };
  }
  return { envoye: true };
}

// Données communes aux modèles de commande ({{ params.* }})
export function paramsDemande({ numero, client, lignes, total, date, paiement }) {
  const { sousTotal, livraison } = detailCommande({ lignes, total });
  // Adresse détaillée ; les commandes anciennes n'ont que le bloc « adresse » sur plusieurs lignes
  const bloc = String(client.adresse || "").split("\n");
  return {
    numero,
    prenom: client.prenom || client.nom.split(" ")[0],
    nom: client.nom,
    email: client.email,
    ...(client.telephone ? { telephone: client.telephone } : {}),
    adresse: client.adresse,
    adresse_rue: client.adresse_rue || bloc[0] || "",
    ...(client.adresse_complement ? { adresse_complement: client.adresse_complement } : {}),
    code_postal: client.code_postal || "",
    ville: client.ville || (client.adresse_rue ? "" : bloc.slice(1).join(" ")),
    ...(client.message ? { message: client.message } : {}),
    date: new Date(date || Date.now()).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }),
    paiement: paiement || (client.mode_paiement === "stripe" ? "Carte bancaire" : "À convenir avec l'atelier"),
    sous_total: euros(sousTotal),
    livraison: livraison > 0 ? euros(livraison) : "Offerte",
    total: euros(total),
    nb_pieces: lignes.reduce((s, l) => s + l.quantite, 0),
    lignes: lignes.map((l) => ({
      nom: l.nom,
      taille: l.taille,
      quantite: l.quantite,
      prix: euros(l.prix_unitaire * l.quantite),
      ...(l.image ? { image: absolue(l.image) } : {}),
    })),
  };
}

// Éléments réutilisables -------------------------------------------------------

export const titre = (t) =>
  `<h1 style="margin:0 0 6px;font-family:${TITRE};font-weight:700;font-size:24px;line-height:1.25;color:${C.encre}">${t}</h1>`;
export const manuscrit = (t) =>
  `<p style="margin:0 0 6px;font-family:${MANUSCRIT};font-size:15px;color:${C.gris}">${t}</p>`;
export const paragraphe = (t) =>
  `<p style="margin:0 0 14px;font-family:${TEXTE};font-size:15px;line-height:1.6;color:${C.encre}">${t}</p>`;
export const etiquette = (t) =>
  `<p style="margin:22px 0 8px;font-family:${TITRE};font-size:12px;font-weight:bold;letter-spacing:1px;text-transform:uppercase;color:${C.or}">${t}</p>`;
export const bouton = (texte, href) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 6px"><tr><td style="border-radius:999px;background:${C.accent}">
<a href="${href}" style="display:inline-block;padding:13px 28px;font-family:${TITRE};font-weight:700;font-size:14px;color:${C.creme};text-decoration:none;border-radius:999px">${texte}</a></td></tr></table>`;
export const encadre = (contenu) =>
  `<div style="margin:16px 0;padding:14px 18px;background:${C.blanc};border-left:3px solid ${C.accent};border-radius:6px;font-family:${TEXTE};font-size:14px;line-height:1.6;color:${C.encre}">${contenu}</div>`;

// Liste des pièces avec vignette, quantité et prix
export function tableLignes(lignes, total) {
  const { sousTotal, livraison } = detailCommande({ lignes, total });
  const rangs = lignes
    .map((l) => `<tr>
<td width="68" style="padding:10px 0;border-bottom:1px dashed ${C.sable}">${l.image ? `<img src="${echapper(absolue(l.image))}" width="56" height="56" alt="" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:10px;background:#e7ddd0">` : ""}</td>
<td style="padding:10px 8px;border-bottom:1px dashed ${C.sable};font-family:${TEXTE};font-size:14px;color:${C.encre}"><strong style="font-family:${TITRE}">${echapper(l.nom)}</strong><br><span style="color:${C.gris};font-size:13px">Taille ${echapper(l.taille)} · Qté ${l.quantite}</span></td>
<td align="right" style="padding:10px 0;border-bottom:1px dashed ${C.sable};font-family:${TITRE};font-size:15px;color:${C.encre};white-space:nowrap">${euros(l.prix_unitaire * l.quantite)}</td></tr>`)
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${rangs}
<tr><td></td><td style="padding:14px 8px 0;font-family:${TEXTE};font-size:14px;color:${C.gris}">Sous-total</td>
<td align="right" style="padding:14px 0 0;font-family:${TEXTE};font-size:14px;color:${C.encre};white-space:nowrap">${euros(sousTotal)}</td></tr>
<tr><td></td><td style="padding:4px 8px 0;font-family:${TEXTE};font-size:14px;color:${C.gris}">Livraison</td>
<td align="right" style="padding:4px 0 0;font-family:${TEXTE};font-size:14px;color:${C.encre};white-space:nowrap">${livraison > 0 ? euros(livraison) : "Offerte"}</td></tr>
<tr><td></td><td style="padding:14px 8px 0;font-family:${TITRE};font-size:15px;color:${C.encre}"><strong>Total</strong></td>
<td align="right" style="padding:14px 0 0;font-family:${TITRE};font-size:20px;font-weight:700;color:${C.accent};white-space:nowrap">${euros(total)}</td></tr></table>`;
}

// Mise en page commune, sobre (même style que les modèles Brevo de emails/generer.py)
export function gabarit(contenu, { apercu = "" } = {}) {
  const site = SITE_URL();
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>${NOM_BOUTIQUE}</title></head>
<body style="margin:0;padding:0;background:#f5f5f3">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${echapper(apercu)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f3">
<tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid #e6e6e6">
  <tr><td align="center" style="padding:26px 32px 22px;border-bottom:1px solid #e6e6e6">
    <a href="${site}" style="text-decoration:none"><img src="${site}/mails/sceau.png" width="96" height="96" alt="Aubatifé, Augustin, Baptiste, Timothée et Félix" style="display:block;width:96px;height:96px;border:0;margin:0 auto 12px"></a>
    <a href="${site}" style="font-family:${TEXTE};font-size:16px;font-weight:bold;letter-spacing:4px;color:#1f1f1f;text-decoration:none">AUBATIFÉ</a>
  </td></tr>
  <tr><td style="padding:30px 32px 32px">${contenu}</td></tr>
  <tr><td align="center" style="padding:20px 32px 24px;border-top:1px solid #e6e6e6;font-family:${TEXTE};font-size:12px;line-height:1.7;color:#6b6b6b">
    Aubatifé · Vêtements d'enfants cousus main à Nantes<br>
    <a href="${site}" style="color:#6b6b6b">aubatife.fr</a> · <a href="mailto:${EMAIL_ATELIER()}" style="color:#6b6b6b">${EMAIL_ATELIER()}</a>
  </td></tr>
</table></td></tr></table></body></html>`;
}

// Les mails de la demande de commande ----------------------------------------

export function mailRecapClient({ numero, client, lignes, total }) {
  const prenom = echapper(client.nom.split(" ")[0]);
  return gabarit(
    `${manuscrit(`Merci ${prenom} !`)}
${titre(`Récapitulatif de ta demande de commande n° ${numero}`)}
${paragraphe("Ta demande de commande a bien été envoyée à l'atelier. Rien n'a été débité : notre équipe te répondra sous 48&nbsp;heures pour confirmer les détails et convenir ensemble du paiement. La couture commence dès que tout est validé.")}
${etiquette("Tes pièces")}
${tableLignes(lignes, total)}
${etiquette("Livraison")}
${encadre(`<strong>${echapper(client.nom)}</strong><br><span style="white-space:pre-line">${echapper(client.adresse)}</span>${client.telephone ? `<br>${echapper(client.telephone)}` : ""}`)}
${client.message ? `${etiquette("Ton mot pour l'atelier")}${encadre(`<span style="white-space:pre-line">${echapper(client.message)}</span>`)}` : ""}
${bouton("Continuer à flâner sur la boutique", `${SITE_URL()}/boutique`)}
${paragraphe(`<span style="font-size:13px;color:${C.gris}">Une question, une envie de changer une taille ? Réponds simplement à ce mail.</span>`)}`,
    { apercu: "Notre équipe te répond sous 48 heures." }
  );
}

export function mailAlerteAtelier({ numero, client, lignes, total }) {
  return gabarit(
    `${titre(`Nouvelle demande de commande n° ${numero}`)}
${paragraphe(`<strong>${euros(total)}</strong> · ${lignes.reduce((s, l) => s + l.quantite, 0)} pièce(s) · en attente de validation`)}
${etiquette("Cliente")}
${encadre(`<strong>${echapper(client.nom)}</strong><br><a href="mailto:${echapper(client.email)}" style="color:${C.accent}">${echapper(client.email)}</a>${client.telephone ? `<br><a href="tel:${echapper(client.telephone)}" style="color:${C.accent}">${echapper(client.telephone)}</a>` : ""}<br><span style="white-space:pre-line">${echapper(client.adresse)}</span>`)}
${client.message ? `${etiquette("Son mot")}${encadre(`<span style="white-space:pre-line">${echapper(client.message)}</span>`)}` : ""}
${etiquette("Pièces")}
${tableLignes(lignes, total)}
${bouton("Valider ou refuser dans le tableau de bord", `${SITE_URL()}/admin`)}
${paragraphe(`<span style="font-size:13px;color:${C.gris}">Réponds à ce mail pour écrire directement à ${echapper(client.nom)}.</span>`)}`,
    { apercu: `${client.nom} · ${euros(total)}` }
  );
}

export function mailMessageContact({ nom, email, sujet, message }) {
  return gabarit(
    `${titre(`Nouveau message de ${echapper(nom)}`)}
${paragraphe(`<a href="mailto:${echapper(email)}" style="color:${C.accent}">${echapper(email)}</a>${sujet ? ` · ${echapper(sujet)}` : ""}`)}
${encadre(`<span style="white-space:pre-line">${echapper(message)}</span>`)}`,
    { apercu: sujet || message.slice(0, 80) }
  );
}
