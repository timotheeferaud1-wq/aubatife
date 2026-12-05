import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { clientConnecte, fermerSession } from "@/lib/comptes";

// « Supprimer mon compte » : le compte est désactivé, rien n'est effacé
// (les commandes restent pour la comptabilité). L'atelier voit « désactivé par la cliente ».
export async function POST(req) {
  const { confirmation } = await req.json().catch(() => ({}));
  if (confirmation !== "SUPPRIMER") return NextResponse.json({ erreur: "Écris SUPPRIMER pour confirmer." }, { status: 400 });
  const db = supabaseAdmin();
  const client = await clientConnecte(db);
  if (!client) return NextResponse.json({ erreur: "Ta session a expiré, reconnecte-toi." }, { status: 401 });
  await db.from("clients").update({ actif: false, desactive_le: new Date().toISOString(), desactive_par: "client" }).eq("id", client.id);
  await db.from("sessions_clients").delete().eq("client_id", client.id);
  await fermerSession(db);
  return NextResponse.json({ ok: true });
}
