import { NextResponse } from "next/server";
import { refusAdmin } from "@/lib/admin";
import { notifierVente, envoyerSlack } from "@/lib/slack";

export const dynamic = "force-dynamic";

// Bouton « Tester Slack » de l'admin : un message de test dans chacun des trois canaux.
export async function POST(req) {
  const refus = refusAdmin(req);
  if (refus) return NextResponse.json({ erreur: refus }, { status: 401 });
  const dans7 = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const [v, c, a] = await Promise.all([
    notifierVente({
      numero: "TEST", total: 37.99, prenom: "Essai", nom_famille: "(message de test)", code_postal: "", ville: "", date_echeance: dans7,
      lignes: [{ nom: "Le Pantalon baggy en velours côtelé taupe", taille: "2 ans", quantite: 1, prix_unitaire: 34 }],
    }),
    envoyerSlack("chaud", "🧪 *Échauffement :* test du canal des actions chaudes (paniers, favoris, recrues, abonnés). Rien à faire !"),
    envoyerSlack("attentes", "🧪 *Échauffement :* test du canal des attentes. Ici arrivent les demandes sur mesure, les messages et le point du matin."),
  ]);
  const ko = [["ventes", v], ["actions chaudes", c], ["attentes", a]].filter(([, r]) => !r.ok).map(([n, r]) => `${n} : ${r.erreur}`);
  if (ko.length) return NextResponse.json({ erreur: ko.join(" · ") }, { status: 502 });
  return NextResponse.json({ ok: true });
}
