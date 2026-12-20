import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { verifierWebhook } from "@/lib/stripe";
import { marquerPayee, abandonner } from "@/lib/commandes";

export const dynamic = "force-dynamic";

// Événements envoyés par Stripe (Développeurs › Webhooks) :
// checkout.session.completed, checkout.session.async_payment_succeeded,
// checkout.session.async_payment_failed, checkout.session.expired
export async function POST(req) {
  const corps = await req.text();
  let evenement;
  try {
    evenement = verifierWebhook(corps, req.headers.get("stripe-signature"));
  } catch (e) {
    // Trace visible dans les logs Vercel : signature absente, trop ancienne, invalide (mauvais whsec_) ou secret manquant
    console.error("[stripe] webhook refusé :", e.message, "| en-tête signature présent :", Boolean(req.headers.get("stripe-signature")), "| hôte :", req.headers.get("host"));
    return NextResponse.json({ erreur: e.message }, { status: 400 });
  }
  console.info("[stripe] webhook reçu :", evenement.type, evenement.id);

  const session = evenement.data?.object;
  const db = supabaseAdmin();
  try {
    switch (evenement.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await marquerPayee(db, session); // ne fait rien tant que le paiement n'est pas « paid »
        break;
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired":
        await abandonner(db, session);
        break;
    }
  } catch (e) {
    console.error("[stripe] webhook :", evenement.type, e.message);
    return NextResponse.json({ erreur: e.message }, { status: 500 }); // Stripe réessaiera
  }
  return NextResponse.json({ recu: true });
}
