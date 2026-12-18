import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin } from "@/lib/admin";
import { lirePaiement, stripeActif } from "@/lib/stripe";

export const dynamic = "force-dynamic";

// Ce que la cliente a payé par Stripe pour une commande, et ce qui est déjà remboursé (en euros)
export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return NextResponse.json({ erreur: refus }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  const { data: c, error } = await supabaseAdmin().from("commandes").select("stripe_payment_intent").eq("id", id).single();
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });
  if (!c.stripe_payment_intent || !stripeActif()) return NextResponse.json({ paiement: null });
  try {
    const p = await lirePaiement(c.stripe_payment_intent);
    return NextResponse.json({ paiement: { paye: p.paye / 100, rembourse: p.rembourse / 100, restant: p.restant / 100, statut: p.statut } });
  } catch (e) {
    return NextResponse.json({ erreur: `Stripe : ${e.message}` }, { status: 502 });
  }
}
