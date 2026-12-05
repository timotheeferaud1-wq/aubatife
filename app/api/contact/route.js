import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { envoyerEmail, gabarit, echapper, EMAIL_ATELIER } from "@/lib/email";

export async function POST(req) {
  const { nom, email, sujet, message } = await req.json().catch(() => ({}));
  const texte = (v, max) => String(v || "").trim().slice(0, max);

  const ligne = { nom: texte(nom, 120), email: texte(email, 200), sujet: texte(sujet, 120), message: texte(message, 5000) };
  if (!ligne.nom || !/^\S+@\S+\.\S+$/.test(ligne.email) || !ligne.message) {
    return NextResponse.json({ erreur: "Champs manquants." }, { status: 400 });
  }

  const { error } = await supabaseAdmin().from("messages").insert(ligne);
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });

  await envoyerEmail({
    a: EMAIL_ATELIER(),
    sujet: `Nouveau message : ${ligne.sujet || "sans sujet"}`,
    repondreA: { email: ligne.email, name: ligne.nom },
    html: gabarit(`<h2 style="margin-top:0">Nouveau message de ${echapper(ligne.nom)}</h2>
<p><a href="mailto:${echapper(ligne.email)}">${echapper(ligne.email)}</a>${ligne.sujet ? ` · ${echapper(ligne.sujet)}` : ""}</p>
<p style="white-space:pre-line">${echapper(ligne.message)}</p>`),
  }).catch(() => {});

  return NextResponse.json({ ok: true });
}
