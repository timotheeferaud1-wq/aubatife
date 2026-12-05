import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { normaliserEmail, verifierCode, ouvrirSession } from "@/lib/comptes";

// Étape 2 : le code reçu par e-mail. Il confirme l'adresse et ouvre la session ;
// la cliente choisit ensuite son mot de passe (première fois ou mot de passe oublié).
export async function POST(req) {
  const { email, code } = await req.json().catch(() => ({}));
  if (!/^\d{6}$/.test(String(code || "").trim())) return NextResponse.json({ erreur: "Le code contient 6 chiffres." }, { status: 400 });
  const db = supabaseAdmin();
  const { data: client } = await db.from("clients").select("id, actif, email_verifie_le").eq("email", normaliserEmail(email)).maybeSingle();
  if (!client || !client.actif) return NextResponse.json({ erreur: "Code incorrect." }, { status: 400 });

  const r = await verifierCode(db, client.id, code);
  if (r.erreur) return NextResponse.json({ erreur: r.erreur }, { status: 400 });

  await db.from("clients").update({
    email_verifie_le: client.email_verifie_le || new Date().toISOString(),
    echecs_connexion: 0, bloque_jusqua: null, derniere_connexion: new Date().toISOString(),
  }).eq("id", client.id);
  await ouvrirSession(db, client.id);
  return NextResponse.json({ etape: "nouveau_mot_de_passe" });
}
