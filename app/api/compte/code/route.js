import { NextResponse } from "next/server";
import { actionRecrue } from "@/lib/slack";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { normaliserEmail, emailValide, creerCode } from "@/lib/comptes";
import { envoyerModele, MODELES } from "@/lib/email";

// Étape 1 de la connexion : l'e-mail. Si le compte a un mot de passe, on le demande ;
// sinon (première fois) ou si `oubli` est demandé, on envoie un code à 6 chiffres par e-mail.
export async function POST(req) {
  const { email: brut, oubli } = await req.json().catch(() => ({}));
  const email = normaliserEmail(brut);
  if (!emailValide(email)) return NextResponse.json({ erreur: "Indique une adresse e-mail valide." }, { status: 400 });

  const db = supabaseAdmin();
  let { data: client } = await db.from("clients").select("id, prenom, actif, mot_de_passe_hash").eq("email", email).maybeSingle();
  if (client && !client.actif) {
    return NextResponse.json({ erreur: "Ce compte a été désactivé. Écris-nous à contact@aubatife.fr pour le réactiver." }, { status: 403 });
  }
  if (client?.mot_de_passe_hash && !oubli) return NextResponse.json({ etape: "mot_de_passe" });

  // Première inscription sans commande : le compte est créé, vide
  if (!client) {
    const { data, error } = await db.from("clients").insert({ email }).select("id, prenom").single();
    if (error) return NextResponse.json({ erreur: "Le compte n'a pas pu être créé." }, { status: 500 });
    client = data;
    await actionRecrue({ email }, "création de compte").catch(() => {});
  }

  const { code, erreur } = await creerCode(db, client.id);
  if (erreur) return NextResponse.json({ erreur }, { status: 429 });
  const { envoye } = await envoyerModele({ modele: MODELES.code(), a: email, params: { code, prenom: client.prenom || "" }, copie: false });
  if (!envoye) return NextResponse.json({ erreur: "Le code n'a pas pu être envoyé. Réessaie dans un instant." }, { status: 502 });
  return NextResponse.json({ etape: "code" });
}
