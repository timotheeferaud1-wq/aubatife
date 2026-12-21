import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { clientConnecte, texte } from "@/lib/comptes";
import { abonner, desabonner, estAbonne } from "@/lib/newsletter";

export const dynamic = "force-dynamic";

// Le compte connecté et ses commandes
export async function GET() {
  const db = supabaseAdmin();
  const client = await clientConnecte(db);
  if (!client) return NextResponse.json({ client: null });
  // Commandes du compte, et celles passées avec la même adresse avant sa création
  const champs = "id, numero, lignes, total, statut, created_at, date_livraison_prevue, numero_suivi, transporteur, adresse";
  const [parCompte, parEmail] = await Promise.all([
    db.from("commandes").select(champs).eq("client_id", client.id).not("statut", "in", "(attente_paiement,abandonnee,sur_mesure_a_valider,sur_mesure_precision,sur_mesure_refusee)"),
    db.from("commandes").select(champs).eq("email", client.email).not("statut", "in", "(attente_paiement,abandonnee,sur_mesure_a_valider,sur_mesure_precision,sur_mesure_refusee)"),
  ]);
  const vues = new Map();
  for (const c of [...(parCompte.data || []), ...(parEmail.data || [])]) vues.set(c.id, c);
  const commandes = [...vues.values()].sort((a, b) => b.created_at.localeCompare(a.created_at)).map(({ id, ...c }) => c);
  const newsletter = await estAbonne(db, client.email).catch(() => false);
  return NextResponse.json({ client: { ...client, newsletter }, commandes: commandes || [] });
}

// Mettre à jour ses coordonnées
export async function PATCH(req) {
  const corps = await req.json().catch(() => ({}));
  const db = supabaseAdmin();
  const client = await clientConnecte(db);
  if (!client) return NextResponse.json({ erreur: "Ta session a expiré, reconnecte-toi." }, { status: 401 });
  // Abonnement à la lettre de l'atelier (onglet Réglages)
  if (typeof corps.newsletter === "boolean") {
    if (corps.newsletter) await abonner(db, { email: client.email, prenom: client.prenom, nom: client.nom, source: "espace_client", clientId: client.id });
    else await desabonner(db, client.email);
    return NextResponse.json({ ok: true, newsletter: corps.newsletter });
  }
  const maj = {};
  for (const [cle, max] of Object.entries({ prenom: 80, nom: 80, telephone: 30, adresse_rue: 200, adresse_complement: 200, code_postal: 10, ville: 100 })) {
    if (cle in corps) maj[cle] = texte(corps[cle], max) || null;
  }
  if (maj.code_postal && !/^\d{5}$/.test(maj.code_postal)) return NextResponse.json({ erreur: "Le code postal contient 5 chiffres." }, { status: 400 });
  const { data, error } = await db.from("clients").update(maj).eq("id", client.id).select("id").single();
  if (error || !data) return NextResponse.json({ erreur: "Tes informations n'ont pas pu être enregistrées." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
