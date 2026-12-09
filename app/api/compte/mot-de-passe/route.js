import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { clientConnecte, hacherMotDePasse, motDePasseValide } from "@/lib/comptes";
import { abonner } from "@/lib/newsletter";

// Choisir (ou changer) son mot de passe, une fois connecté·e par code ou par mot de passe
export async function POST(req) {
  const { motDePasse, newsletter } = await req.json().catch(() => ({}));
  if (!motDePasseValide(motDePasse)) return NextResponse.json({ erreur: "Ton mot de passe doit faire au moins 8 caractères." }, { status: 400 });
  const db = supabaseAdmin();
  const client = await clientConnecte(db);
  if (!client) return NextResponse.json({ erreur: "Ta session a expiré, reconnecte-toi." }, { status: 401 });
  const { error } = await db.from("clients").update({ mot_de_passe_hash: hacherMotDePasse(motDePasse) }).eq("id", client.id);
  if (error) return NextResponse.json({ erreur: "Le mot de passe n'a pas pu être enregistré." }, { status: 500 });
  // Case « Recevoir la lettre de l'atelier » cochée à l'inscription
  if (newsletter === true) await abonner(db, { email: client.email, prenom: client.prenom, nom: client.nom, source: "inscription", clientId: client.id }).catch(() => {});
  return NextResponse.json({ ok: true });
}
