// Sur mesure (serveur uniquement) : mesures de la cliente, mails de chaque étape, lien de paiement privé.
// Parcours : demande (sur_mesure_a_valider) → précision éventuelle (sur_mesure_precision)
// → validée avec un prix (attente_paiement + lien /sur-mesure/<jeton>) → payée (payee, dans le kanban) ou refusée.
import crypto from "node:crypto";
import { envoyerEmail, echapper, euros, SITE_URL, EMAIL_ATELIER } from "@/lib/email";
import { GUIDE_TAILLES } from "@/lib/produits";

export const STATUTS_SUR_MESURE = ["sur_mesure_a_valider", "sur_mesure_precision", "sur_mesure_refusee"];
export const nouveauJeton = () => crypto.randomBytes(24).toString("base64url");
export const lienPaiement = (jeton) => `${SITE_URL()}/sur-mesure/${jeton}`;
export const jetonValide = (j) => /^[A-Za-z0-9_-]{20,64}$/.test(String(j || ""));

// Nombre en cm, accepté entre min et max (virgule permise)
export function cm(v, min, max) {
  const n = Math.round(Number(String(v ?? "").replace(",", ".")) * 10) / 10;
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

// Taille standard la plus proche, d'après la hauteur de l'enfant
export function repereTaille(h) {
  const ref = GUIDE_TAILLES.map(([t, v]) => [t, parseInt(v, 10)]);
  let dessous = null, dessus = null;
  for (const x of ref) { if (x[1] <= h) dessous = x; if (x[1] >= h && !dessus) dessus = x; }
  if (dessous && dessous[1] === h) return `pile le ${dessous[0]} (${dessous[1]} cm)`;
  if (dessous && dessus) return `entre ${dessous[0]} (${dessous[1]} cm) et ${dessus[0]} (${dessus[1]} cm)`;
  if (dessus) return `plus petit que le ${dessus[0]} (${dessus[1]} cm)`;
  return `plus grand que le ${dessous[0]} (${dessous[1]} cm)`;
}

export const texteMesures = (m) => [
  `Hauteur ${m?.hauteur} cm`, `Tour de poitrine ${m?.poitrine} cm`, m?.longueur ? `Longueur ${m.longueur} cm` : null,
].filter(Boolean).join(" · ");

// Mise en page commune des mails sur mesure : simple et lisible partout
function gabarit({ titre, paragraphes, bouton }) {
  const corps = paragraphes.filter(Boolean).map((p) => `<p style="margin:0 0 14px;font:15px/1.55 Arial,Helvetica,sans-serif;color:#2e2b24">${p}</p>`).join("");
  const action = bouton
    ? `<p style="margin:22px 0"><a href="${echapper(bouton.url)}" style="display:inline-block;padding:13px 26px;border-radius:999px;background:#36332a;color:#ffffff;font:bold 15px Arial,Helvetica,sans-serif;text-decoration:none">${echapper(bouton.texte)}</a></p>`
    : "";
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f5f2ec;padding:24px">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;padding:28px">
<h1 style="margin:0 0 18px;font:bold 20px Arial,Helvetica,sans-serif;color:#2e2b24">${echapper(titre)}</h1>${corps}${action}
<p style="margin:24px 0 0;font:13px/1.5 Arial,Helvetica,sans-serif;color:#6b6457">Aubatifé · une question ? Réponds simplement à ce mail.</p>
</div></body></html>`;
}

const piece = (c) => {
  const l = c.lignes?.[0] || {};
  return `${echapper(l.nom || "Pièce")}${l.quantite > 1 ? ` × ${l.quantite}` : ""}`;
};

// 1. Demande reçue : alerte pour l'atelier, confirmation pour la cliente
export async function mailsDemande(c) {
  const m = c.sur_mesure || {};
  const lien = `${SITE_URL()}/admin`;
  await Promise.allSettled([
    envoyerEmail({
      a: EMAIL_ATELIER(), sujet: `Sur mesure à valider · n° ${c.numero} · ${c.nom}`,
      repondreA: { email: c.email, name: c.nom },
      html: gabarit({
        titre: `Nouvelle demande sur mesure n° ${c.numero}`,
        paragraphes: [
          `<strong>${echapper(c.nom)}</strong> (${echapper(c.email)}) demande : ${piece(c)}.`,
          echapper(texteMesures(m)) + `<br><span style="color:#6b6457">Repère : ${echapper(repereTaille(Number(m.hauteur)))}</span>`,
          m.precision ? `« ${echapper(m.precision)} »` : null,
          "À valider (avec le prix) dans le tableau de bord, rubrique Sur mesure.",
        ],
        bouton: { url: lien, texte: "Ouvrir le tableau de bord" },
      }),
    }),
    envoyerEmail({
      a: c.email, nomA: c.nom, sujet: "J'ai bien reçu ta demande sur mesure",
      html: gabarit({
        titre: `Merci ${c.prenom || ""} !`.trim(),
        paragraphes: [
          `J'ai bien reçu ta demande sur mesure pour : ${piece(c)}.`,
          `Tes mesures : ${echapper(texteMesures(m))}.`,
          "Je les vérifie et je reviens vers toi très vite avec un lien pour payer. Tu ne paies rien d'ici là.",
        ],
      }),
    }),
  ]);
}

// 2. Validée : lien de paiement privé
export function mailValidation(c, message) {
  return envoyerEmail({
    a: c.email, nomA: c.nom, sujet: `Ta pièce sur mesure est validée · n° ${c.numero}`,
    html: gabarit({
      titre: "C'est validé !",
      paragraphes: [
        `Tes mesures sont parfaites pour : ${piece(c)}.`,
        message ? `« ${echapper(message)} »` : null,
        `Prix : <strong>${euros(c.lignes?.[0]?.prix_unitaire || 0)}</strong>${c.lignes?.[0]?.quantite > 1 ? " la pièce" : ""}, plus la livraison. Dès ton paiement, je lance la couture.`,
      ],
      bouton: { url: lienPaiement(c.jeton_paiement), texte: "Payer ma pièce sur mesure" },
    }),
  });
}

// 3. Précision demandée
export function mailPrecision(c, message) {
  return envoyerEmail({
    a: c.email, nomA: c.nom, sujet: `Une précision pour ta pièce sur mesure · n° ${c.numero}`,
    html: gabarit({
      titre: "Une petite précision",
      paragraphes: [
        `Avant de valider ta demande (${piece(c)}), j'ai besoin d'une précision :`,
        message ? `« ${echapper(message)} »` : "Peux-tu me redonner tes mesures ?",
        "Réponds simplement à ce mail, je valide ensuite.",
      ],
    }),
  });
}

// 4. Refusée
export function mailRefus(c, message) {
  return envoyerEmail({
    a: c.email, nomA: c.nom, sujet: `Ta demande sur mesure · n° ${c.numero}`,
    html: gabarit({
      titre: "Désolée…",
      paragraphes: [
        `Je ne peux malheureusement pas réaliser ta demande sur mesure (${piece(c)}).`,
        message ? `« ${echapper(message)} »` : null,
        "Tu n'as rien payé. N'hésite pas à me répondre si tu veux qu'on trouve une autre solution.",
      ],
    }),
  });
}
