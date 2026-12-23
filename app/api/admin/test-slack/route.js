import { NextResponse } from "next/server";
import { refusAdmin } from "@/lib/admin";
import { notifierVente } from "@/lib/slack";

export const dynamic = "force-dynamic";

// Bouton « Tester Slack » de l'admin : envoie une fausse vente dans le canal des ventes.
export async function POST(req) {
  const refus = refusAdmin(req);
  if (refus) return NextResponse.json({ erreur: refus }, { status: 401 });
  const dans7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const r = await notifierVente({
    numero: "TEST", total: 37.99, prenom: "Essai", nom_famille: "(message de test)", code_postal: "", ville: "", date_echeance: dans7,
    lignes: [{ nom: "Le Pantalon baggy en velours côtelé taupe", taille: "2 ans", quantite: 1, prix_unitaire: 34 }],
  });
  if (!r.ok) return NextResponse.json({ erreur: r.erreur }, { status: 502 });
  return NextResponse.json({ ok: true });
}
