// Génère le HTML des modèles Brevo (balises {{ params.* }}) à partir du gabarit du site.
// Usage : SITE_URL=https://www.aubatife.fr node scripts/modeles-brevo.mjs  →  écrit les modèles dans brevo/*.html
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";

const racine = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
// lib/email.js est un module ES chargé par Next : copie temporaire en .mjs pour Node
const copie = path.join(os.tmpdir(), "gabarit-aubatife.mjs");
fs.copyFileSync(path.join(racine, "lib/email.js"), copie);
fs.copyFileSync(path.join(racine, "lib/site.js"), path.join(os.tmpdir(), "site.js"));
process.env.SITE_URL ||= "https://www.aubatife.fr";
const SITE = process.env.SITE_URL.replace(/\/$/, "");
const { gabarit, titre, manuscrit, paragraphe, etiquette, bouton, encadre } = await import(pathToFileURL(copie).href);

const C = { encre: "#3a2d25", gris: "#5e4c40", sable: "#a89889", accent: "#a3305b", fond: "#e7ddd0" };
const TITRE = "'Courier Prime','Courier New',Courier,monospace";
const TEXTE = "'DM Sans',Helvetica,Arial,sans-serif";

// Pièces : une ligne de tableau par pièce, boucle placée entre les <tr>.
const pieces = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">
{% for l in params.lignes %}<tr>
<td width="68" style="padding:10px 0;border-bottom:1px dashed ${C.sable}">{% if l.image %}<img src="{{ l.image }}" width="56" height="56" alt="{{ l.nom }}" style="display:block;width:56px;height:56px;object-fit:cover;border-radius:10px;background:${C.fond}">{% endif %}</td>
<td style="padding:10px 8px;border-bottom:1px dashed ${C.sable};font-family:${TEXTE};font-size:14px;color:${C.encre}"><strong style="font-family:${TITRE}">{{ l.nom }}</strong><br><span style="color:${C.gris};font-size:13px">Taille {{ l.taille }} · Qté {{ l.quantite }}</span></td>
<td align="right" style="padding:10px 0;border-bottom:1px dashed ${C.sable};font-family:${TITRE};font-size:15px;color:${C.encre};white-space:nowrap">{{ l.prix }}</td></tr>
{% endfor %}<tr><td></td><td style="padding:14px 8px 0;font-family:${TEXTE};font-size:14px;color:${C.gris}">Livraison</td>
<td align="right" style="padding:14px 0 0;font-family:${TEXTE};font-size:14px;color:${C.encre};white-space:nowrap">{{ params.livraison | default:"Offerte" }}</td></tr>
<tr><td></td><td style="padding:14px 8px 0;font-family:${TITRE};font-size:15px;color:${C.encre}"><strong>Total</strong><br><span style="font-family:${TEXTE};font-size:12px;color:${C.gris}">Livraison comprise</span></td>
<td align="right" style="padding:14px 0 0;font-family:${TITRE};font-size:20px;font-weight:700;color:${C.accent};white-space:nowrap">{{ params.total }}</td></tr></table>`;

const adresse = `<strong>{{ params.nom }}</strong><br><span style="white-space:pre-line">{{ params.adresse }}</span>{% if params.telephone %}<br>{{ params.telephone }}{% endif %}`;
const motCliente = (libelle) => `{% if params.message %}${etiquette(libelle)}${encadre(`<span style="white-space:pre-line">{{ params.message }}</span>`)}{% endif %}`;

const recap = gabarit(
  `${manuscrit(`Merci {{ params.prenom | default:"à toi" }} !`)}
${titre("Récapitulatif de ta demande de commande n° {{ params.numero }}")}
${paragraphe("Ta demande de commande a bien été envoyée à l'atelier. Rien n'a été débité : notre équipe te répondra sous 48&nbsp;heures pour confirmer les détails et convenir ensemble du paiement. La couture commence dès que tout est validé.")}
${etiquette("Tes pièces")}
${pieces}
${etiquette("Livraison")}
${encadre(adresse)}
${motCliente("Ton mot pour l'atelier")}
${bouton("Voir la boutique", `${SITE}/boutique`)}
${paragraphe(`<span style="font-size:13px;color:${C.gris}">Une question, une envie de changer une taille ? Réponds simplement à ce mail.</span>`)}`,
  { apercu: "Notre équipe te répond sous 48 heures pour confirmer et convenir du paiement." }
);

const alerte = gabarit(
  `${titre("Nouvelle demande de commande n° {{ params.numero }}")}
${paragraphe("<strong>{{ params.total }}</strong> · {{ params.nb_pieces }} pièce(s) · en attente de validation")}
${etiquette("Cliente")}
${encadre(`<strong>{{ params.nom }}</strong><br><a href="mailto:{{ params.email }}" style="color:${C.accent}">{{ params.email }}</a>{% if params.telephone %}<br>{{ params.telephone }}{% endif %}<br><span style="white-space:pre-line">{{ params.adresse }}</span>`)}
${motCliente("Son mot")}
${etiquette("Pièces")}
${pieces}
${bouton("Ouvrir le tableau de bord", `${SITE}/admin`)}
${paragraphe(`<span style="font-size:13px;color:${C.gris}">Réponds à ce mail pour écrire directement à la cliente, puis valide ou refuse la demande dans le tableau de bord.</span>`)}`,
  { apercu: "Une nouvelle demande attend ta validation." }
);

// Code de vérification (première connexion, mot de passe oublié)
const code = gabarit(
  `${titre("Ton code de vérification")}
${paragraphe("Bonjour{% if params.prenom %} {{ params.prenom }}{% endif %}, voici le code pour accéder à ton espace client Aubatifé :")}
<p style="margin:18px 0 18px;text-align:center;font-family:${TITRE};font-weight:700;font-size:38px;letter-spacing:10px;color:${C.accent}">{{ params.code }}</p>
${paragraphe("Il est valable 10&nbsp;minutes. Saisis-le sur la page de connexion, puis choisis ton mot de passe.")}
${paragraphe(`<span style="font-size:13px;color:${C.gris}">Tu n'as rien demandé ? Ignore simplement ce mail : personne ne pourra accéder à ton compte sans ce code.</span>`)}`,
  { apercu: "Ton code est valable 10 minutes." }
);

// Colis en route, avec le numéro de suivi
const expedition = gabarit(
  `${manuscrit("C'est parti !")}
${titre("Ta commande n° {{ params.numero }} est en route")}
${paragraphe("Bonjour {{ params.prenom | default:\"\" }}, tes pièces cousues main viennent d'être confiées à {{ params.transporteur }}.{% if params.date_livraison %} Livraison prévue autour du <strong>{{ params.date_livraison }}</strong>.{% endif %}")}
${etiquette("Numéro de suivi")}
${encadre(`<span style="font-family:${TITRE};font-size:18px;font-weight:700;letter-spacing:1px">{{ params.numero_suivi }}</span>`)}
{% if params.lien_suivi %}${bouton("Suivre mon colis", "{{ params.lien_suivi }}")}{% endif %}
${etiquette("Dans ton colis")}
${pieces}
${etiquette("Livraison")}
${encadre(adresse)}
${paragraphe(`<span style="font-size:13px;color:${C.gris}">Une question sur ta livraison ? Réponds simplement à ce mail.</span>`)}`,
  { apercu: "Ton colis a été remis au transporteur : voici ton numéro de suivi." }
);

// Bienvenue dans la lettre de l'atelier (envoyé à l'abonnement : pied de page, inscription, espace client)
const bienvenue = gabarit(
  `${manuscrit("Bienvenue{% if params.prenom %} {{ params.prenom }}{% endif %} !")}
${titre("Tu es inscrit·e à la lettre de l'atelier")}
${paragraphe("Merci de suivre Aubatifé. Une fois par mois, tu recevras des nouvelles de l'atelier, où chaque pièce est cousue main, à la commande, pour les enfants de 3&nbsp;mois à 6&nbsp;ans.")}
${etiquette("Ce qui t'attend")}
${encadre(`<span style="color:${C.accent}">✶</span>&nbsp; Les nouvelles couleurs et collections, avant tout le monde<br><span style="color:${C.accent}">✶</span>&nbsp; Les ventes privées réservées aux abonné·es<br><span style="color:${C.accent}">✶</span>&nbsp; Les coulisses de l'atelier : tissus, croquis, essayages`)}
${bouton("Découvrir la boutique", `${SITE}/boutique`)}
${paragraphe(`<span style="font-size:13px;color:${C.gris}">Tu reçois ce mail car ton adresse a été inscrite sur aubatife.fr. Ce n'était pas toi, ou tu changes d'avis ? Réponds simplement «&nbsp;stop&nbsp;» à ce mail : tu ne recevras plus rien. Chaque lettre contiendra aussi un lien de désinscription.</span>`)}`,
  { apercu: "Les nouvelles couleurs, les ventes privées et les coulisses, une fois par mois." }
);

const compacte = (h) => h.replace(/\n\s*/g, "\n").replace(/\{#/g, "{ #");
fs.mkdirSync(path.join(racine, "brevo"), { recursive: true });
fs.writeFileSync(path.join(racine, "brevo/recap-client.html"), compacte(recap));
fs.writeFileSync(path.join(racine, "brevo/alerte-atelier.html"), compacte(alerte));
fs.writeFileSync(path.join(racine, "brevo/code-verification.html"), compacte(code));
fs.writeFileSync(path.join(racine, "brevo/expedition.html"), compacte(expedition));
fs.writeFileSync(path.join(racine, "brevo/bienvenue-newsletter.html"), compacte(bienvenue));
console.log("ok", compacte(recap).length, compacte(alerte).length);
