import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { abonner } from "@/lib/newsletter";

// Formulaire « La lettre de l'atelier » (bas de la page d'accueil)
export async function POST(req) {
  const { email, prenom } = await req.json().catch(() => ({}));
  const r = await abonner(supabaseAdmin(), { email, prenom, source: "pied_de_page" });
  if (r.erreur) return NextResponse.json({ erreur: r.erreur }, { status: 400 });
  return NextResponse.json({ ok: true, deja: !r.nouveau });
}
