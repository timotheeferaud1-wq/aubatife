import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin } from "@/lib/admin";

const non = (msg, status = 400) => NextResponse.json({ erreur: msg }, { status });
const STATUTS = ["nouvelle", "payee", "expediee", "livree", "annulee"];

// Toutes les commandes, les plus récentes d'abord
export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { data, error } = await supabaseAdmin()
    .from("commandes")
    .select("id, numero, nom, email, telephone, adresse, message, lignes, total, statut, created_at")
    .order("created_at", { ascending: false });
  if (error) return non(error.message, 500);
  return NextResponse.json({ commandes: data });
}

// Changer le statut d'une commande
export async function PATCH(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { id, statut } = await req.json().catch(() => ({}));
  if (!id || !STATUTS.includes(statut)) return non("Commande ou statut invalide.");
  const { error } = await supabaseAdmin().from("commandes").update({ statut }).eq("id", id);
  if (error) return non(error.message, 500);
  return NextResponse.json({ ok: true });
}
