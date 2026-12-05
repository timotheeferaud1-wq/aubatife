// Envoi d'e-mails par l'API de Brevo (serveur uniquement).
// Variables Vercel : BREVO_API_KEY (obligatoire pour envoyer) et EMAIL_ATELIER (facultatif).
// Sans clé Brevo, rien n'est envoyé : la commande est quand même enregistrée et visible dans /admin.

export const EMAIL_ATELIER = () => process.env.EMAIL_ATELIER || "contact@aubatife.fr";
const NOM_BOUTIQUE = "Ohbatifé";

export const echapper = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const euros = (n) => Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

export async function envoyerEmail({ a, nomA, sujet, html, repondreA }) {
  const cle = process.env.BREVO_API_KEY;
  if (!cle) {
    console.warn(`[email] BREVO_API_KEY absente : e-mail « ${sujet} » non envoyé.`);
    return { envoye: false };
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cle, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: NOM_BOUTIQUE, email: EMAIL_ATELIER() },
      to: [{ email: a, ...(nomA ? { name: nomA } : {}) }],
      ...(repondreA ? { replyTo: repondreA } : {}),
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

// Mise en page commune, sobre, lisible dans tous les logiciels de messagerie.
export const gabarit = (contenu) => `<!doctype html><html><body style="margin:0;padding:24px;background:#f6f1ea;font-family:Georgia,serif;color:#2b2622">
<div style="max-width:560px;margin:0 auto;background:#fff;padding:28px;border-radius:8px">${contenu}
<p style="margin-top:28px;font-size:13px;color:#8a817a">${NOM_BOUTIQUE} · ${EMAIL_ATELIER()}</p></div></body></html>`;

export function tableLignes(lignes, total) {
  const td = 'style="padding:6px 8px;border-bottom:1px solid #eee"';
  const tdD = 'style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right"';
  const rangs = lignes
    .map((l) => `<tr><td ${td}>${echapper(l.nom)}</td><td ${td}>${echapper(l.taille)}</td><td ${tdD}>${l.quantite}</td><td ${tdD}>${euros(l.prix_unitaire * l.quantite)}</td></tr>`)
    .join("");
  return `<table style="width:100%;border-collapse:collapse;font-size:15px">
<tr><th align="left" style="padding:6px 8px">Pièce</th><th align="left" style="padding:6px 8px">Taille</th><th align="right" style="padding:6px 8px">Qté</th><th align="right" style="padding:6px 8px">Prix</th></tr>
${rangs}
<tr><td colspan="3" style="padding:10px 8px"><strong>Total (frais de port inclus)</strong></td><td style="padding:10px 8px;text-align:right"><strong>${euros(total)}</strong></td></tr></table>`;
}
