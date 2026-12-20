// Paiement en ligne par Stripe Checkout (serveur uniquement), sans dépendance : appels directs à l'API Stripe.
// Variables Vercel : STRIPE_SECRET_KEY (sk_test_… ou sk_live_…) et STRIPE_WEBHOOK_SECRET (whsec_…).
// Sans STRIPE_SECRET_KEY, le panier reste en « demande de commande » sans paiement, comme avant.
import crypto from "node:crypto";

export const stripeActif = () => Boolean(process.env.STRIPE_SECRET_KEY);

// Encodage « formulaire » attendu par l'API Stripe (objets et tableaux imbriqués : a[b][0][c]=…)
function encoder(obj, prefixe = "", sortie = new URLSearchParams()) {
  for (const [cle, val] of Object.entries(obj)) {
    if (val === undefined || val === null) continue;
    const nom = prefixe ? `${prefixe}[${cle}]` : cle;
    if (typeof val === "object") encoder(val, nom, sortie);
    else sortie.append(nom, String(val));
  }
  return sortie;
}

async function appelStripe(methode, chemin, corps) {
  const res = await fetch(`https://api.stripe.com/v1${chemin}`, {
    method: methode,
    headers: {
      Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
      ...(corps ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body: corps ? encoder(corps).toString() : undefined,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json?.error?.message || `Stripe a répondu ${res.status}`);
  return json;
}

export const creerSessionPaiement = (params) => appelStripe("POST", "/checkout/sessions", params);
export const lireSessionPaiement = (id) => appelStripe("GET", `/checkout/sessions/${encodeURIComponent(id)}`);

// Vérifie la signature d'un webhook Stripe (en-tête Stripe-Signature : t=…,v1=…) et renvoie l'événement.
export function verifierWebhook(corpsBrut, entete, tolerance = 300) {
  const secret = (process.env.STRIPE_WEBHOOK_SECRET || "").trim(); // un espace ou retour à la ligne collé par erreur ne casse plus la vérification
  if (!secret) throw new Error("STRIPE_WEBHOOK_SECRET absente.");
  const morceaux = String(entete || "").split(",").map((x) => x.split("="));
  const t = morceaux.find(([k]) => k === "t")?.[1];
  const signatures = morceaux.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !signatures.length) throw new Error("Signature absente.");
  if (Math.abs(Date.now() / 1000 - Number(t)) > tolerance) throw new Error("Signature trop ancienne.");
  const attendue = Buffer.from(crypto.createHmac("sha256", secret).update(`${t}.${corpsBrut}`).digest("hex"));
  const ok = signatures.some((s) => {
    const b = Buffer.from(s);
    return b.length === attendue.length && crypto.timingSafeEqual(b, attendue);
  });
  if (!ok) throw new Error("Signature invalide.");
  return JSON.parse(corpsBrut);
}

// Paiement d'une commande : montant encaissé et déjà remboursé (en centimes)
export async function lirePaiement(paymentIntent) {
  const pi = await appelStripe("GET", `/payment_intents/${encodeURIComponent(paymentIntent)}?expand[]=latest_charge`);
  const charge = pi.latest_charge && typeof pi.latest_charge === "object" ? pi.latest_charge : null;
  const paye = pi.amount_received || 0;
  const rembourse = charge?.amount_refunded || 0;
  return { paye, rembourse, restant: Math.max(0, paye - rembourse), devise: pi.currency || "eur", statut: pi.status };
}

// Remboursement (total ou partiel) d'un paiement, en centimes
export const rembourserPaiement = (paymentIntent, montant) =>
  appelStripe("POST", "/refunds", { payment_intent: paymentIntent, amount: montant, reason: "requested_by_customer" });
