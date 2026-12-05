// Génère le HTML des modèles Brevo (balises {{ params.* }}) à partir du gabarit du site.
// Usage : node scripts/modeles-brevo.mjs  →  écrit brevo/recap-client.html et brevo/alerte-atelier.html
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
// lib/email.js est un module ES chargé par Next : copie temporaire en .mjs pour Node
const copie = path.join(os.tmpdir(), "gabarit-ohbatife.mjs");
fs.copyFileSync(path.join(racine, "lib/email.js"), copie);
const { gabarit, titre, manuscrit, paragraphe, etiquette, bouton, encadre } = await import(pathToFileURL(copie).href);

const C = { encre: "#3a2d25", gris: "#5e4c40", sable: "#a89889", accent: "#a3305b", fond: "#d6d2ad" };
const TITRE = "'Courier Prime','Courier New',Courier,monospace";
const TEXTE = "'DM Sans',Helvetica,Arial,sans-serif";

// Pièces : une ligne de tableau par pièce, boucle placée entre les <tr>.
const pieces = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
{% for l in params.lignes %}<tr>
<td width="68" style="padding:10px 0;border-bottom:1px dashed ${C.sable}">{% if l.image %}<img src="{{ l.image }}" width="56" height="56" alt="{{ l.nom }}" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:10px;background:${C.fond}">{% endif %}</td>
<td style="padding:10px 8px;border-bottom:1px dashed ${C.sable};font-family:${TEXTE};font-size:14px;color:${C.encre}"><strong style="font-family:${TITRE}">{{ l.nom }}</strong><br><span style="color:${C.gris};font-size:13px">Taille {{ l.taille }} · Qté {{ l.quantite }}</span></td>
<td align="right" style="padding:10px 0;border-bottom:1px dashed ${C.sable};font-family:${TITRE};font-size:15px;color:${C.encre};white-space:nowrap">{{ l.prix }}</td></tr>
{% endfor %}<tr><td></td><td style="padding:14px 8px 0;font-family:${TITRE};font-size:15px;color:${C.encre}"><strong>Total</strong><br><span style="font-family:${TEXTE};font-size:12px;color:${C.gris}">Frais de port inclus</span></td>
<td align="right" style="padding:14px 0 0;font-family:${TITRE};font-size:20px;font-weight:700;color:${C.accent};white-space:nowrap">{{ params.total }}</td></tr></table>`;

const adresse = `<strong>{{ params.nom }}</strong><br><span style="white-space:pre-line">{{ params.adresse }}</span>{% if params.telephone %}<br>{{ params.telephone }}{% endif %}`;
const motCliente = (libelle) => `{% if params.message %}${etiquette(libelle)}${encadre(`<span style="white-space:pre-line">{{ params.message }}</span>`)}{% endif %}`;

const recap = gabarit(
  `${manuscrit(`Merci {{ params.prenom | default:"à vous" }} !`)}
${titre("Récapitulatif de votre demande de commande n° {{ params.numero }}")}
${paragraphe("Votre demande de commande a bien été envoyée à l'atelier. Rien n'a été débité : notre équipe vous répondra sous 48&nbsp;heures pour confirmer les détails et convenir ensemble du paiement. La couture commence dès que tout est validé.")}
${etiquette("Vos pièces")}
${pieces}
${etiquette("Livraison")}
${encadre(adresse)}
${motCliente("Votre mot pour l'atelier")}
${bouton("Voir la boutique", "https://ohbatife.fr/boutique")}
${paragraphe(`<span style="font-size:13px;color:${C.gris}">Une question, une envie de changer une taille ? Répondez simplement à ce mail.</span>`)}`,
  { apercu: "Notre équipe vous répond sous 48 heures pour confirmer et convenir du paiement." }
);

const alerte = gabarit(
  `${titre("Nouvelle demande de commande n° {{ params.numero }}")}
${paragraphe("<strong>{{ params.total }}</strong> · {{ params.nb_pieces }} pièce(s) · en attente de validation")}
${etiquette("Cliente")}
${encadre(`<strong>{{ params.nom }}</strong><br><a href="mailto:{{ params.email }}" style="color:${C.accent}">{{ params.email }}</a>{% if params.telephone %}<br>{{ params.telephone }}{% endif %}<br><span style="white-space:pre-line">{{ params.adresse }}</span>`)}
${motCliente("Son mot")}
${etiquette("Pièces")}
${pieces}
${bouton("Ouvrir le tableau de bord", "https://ohbatife.fr/admin")}
${paragraphe(`<span style="font-size:13px;color:${C.gris}">Répondez à ce mail pour écrire directement à la cliente, puis validez ou refusez la demande dans le tableau de bord.</span>`)}`,
  { apercu: "Une nouvelle demande attend votre validation." }
);

const compacte = (h) => h.replace(/\n\s*/g, "\n").replace(/\{#/g, "{ #");
fs.mkdirSync(path.join(racine, "brevo"), { recursive: true });
fs.writeFileSync(path.join(racine, "brevo/recap-client.html"), compacte(recap));
fs.writeFileSync(path.join(racine, "brevo/alerte-atelier.html"), compacte(alerte));
console.log("ok", compacte(recap).length, compacte(alerte).length);
