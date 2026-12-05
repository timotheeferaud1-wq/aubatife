import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { connecterParMotDePasse, ouvrirSession } from "@/lib/comptes";

export async function POST(req) {
  const { email, motDePasse } = await req.json().catch(() => ({}));
  const db = supabaseAdmin();
  const r = await connecterParMotDePasse(db, email, motDePasse);
  if (r.erreur) return NextResponse.json({ erreur: r.erreur }, { status: 401 });
  await ouvrirSession(db, r.clientId);
  return NextResponse.json({ ok: true });
}
