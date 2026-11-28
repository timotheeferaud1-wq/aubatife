import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function POST(req) {
  const { nom, email, sujet, message } = await req.json().catch(() => ({}));
  const texte = (v, max) => String(v || "").trim().slice(0, max);

  const ligne = { nom: texte(nom, 120), email: texte(email, 200), sujet: texte(sujet, 120), message: texte(message, 5000) };
  if (!ligne.nom || !/^\S+@\S+\.\S+$/.test(ligne.email) || !ligne.message) {
    return NextResponse.json({ erreur: "Champs manquants." }, { status: 400 });
  }

  const { error } = await supabaseAdmin().from("messages").insert(ligne);
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
