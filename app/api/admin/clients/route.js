import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin } from "@/lib/admin";

const non = (msg, status = 400) => NextResponse.json({ erreur: msg }, { status });

// Comptes clients (sans données de connexion). Les commandes sont déjà chargées par le tableau de bord.
export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { data, error } = await supabaseAdmin().from("clients")
    .select("id, email, prenom, nom, telephone, adresse_rue, adresse_complement, code_postal, ville, email_verifie_le, mot_de_passe_hash, actif, desactive_le, desactive_par, derniere_connexion, created_at")
    .order("created_at", { ascending: false });
  if (error) return non(error.message, 500);
  const clients = data.map(({ mot_de_passe_hash, ...c }) => ({ ...c, compte_active: !!mot_de_passe_hash }));
  return NextResponse.json({ clients });
}

// Réactiver ou désactiver un compte depuis l'atelier
export async function PATCH(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { id, actif } = await req.json().catch(() => ({}));
  if (!id || typeof actif !== "boolean") return non("Client ou état invalide.");
  const maj = actif
    ? { actif: true, desactive_le: null, desactive_par: null }
    : { actif: false, desactive_le: new Date().toISOString(), desactive_par: "admin" };
  const db = supabaseAdmin();
  const { error } = await db.from("clients").update(maj).eq("id", id);
  if (error) return non(error.message, 500);
  if (!actif) await db.from("sessions_clients").delete().eq("client_id", id);
  return NextResponse.json({ ok: true, client: maj });
}
