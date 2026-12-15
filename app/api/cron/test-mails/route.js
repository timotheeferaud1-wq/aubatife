import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { envoyerModele, MODELES, paramsDemande, lienSuivi, dateLongue } from "@/lib/email";

export const dynamic = "force-dynamic";

// TEMPORAIRE : envoie les 5 mails de commande, remplis avec une commande d'exemple, à l'adresse de test.
const DESTINATAIRE = "timothee.feraud@icloud.com";

export async function GET(req) {
  const cle = new URL(req.url).searchParams.get("cle");
  if (!process.env.CRON_SECRET || cle !== process.env.CRON_SECRET) return NextResponse.json({ erreur: "Non autorisé." }, { status: 401 });

  const { data: produits } = await supabaseAdmin().from("produits")
    .select("slug, nom, couleur_label, prix, tailles, produit_images(url, role, ordre)").eq("actif", true).limit(2);
  const lignes = (produits || []).map((p) => ({
    slug: p.slug, nom: `${p.nom} ${p.couleur_label.toLowerCase()}`, taille: p.tailles?.[0] || "2 ans", quantite: 1, prix_unitaire: Number(p.prix),
    image: [...(p.produit_images || [])].sort((a, b) => (a.role !== "packshot") - (b.role !== "packshot") || a.ordre - b.ordre)[0]?.url || null,
  }));
  const total = lignes.reduce((s, l) => s + l.prix_unitaire * l.quantite, 0);
  const client = {
    prenom: "Timothée", nom: "Timothée Feraud", email: DESTINATAIRE, telephone: "06 12 34 56 78", mode_paiement: "stripe",
    adresse_rue: "12 rue des Lilas", adresse_complement: "Bât. B", code_postal: "44000", ville: "Nantes",
    message: "Ceci est une commande de test.",
  };
  const base = paramsDemande({ numero: 9999, client, lignes, total });
  const dans = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

  const envois = [
    ["1. Confirmation de commande", MODELES.recapClient(), base],
    ["2. Nouvelle commande (atelier)", MODELES.alerteAtelier(), base],
    ["3. En cours de création", MODELES.preparation(), { ...base, date_expedition: dateLongue(dans(7)) }],
    ["4. Expédiée", MODELES.expedition(), { ...base, transporteur: "Colissimo", numero_suivi: "6A12345678901", lien_suivi: lienSuivi("colissimo", "6A12345678901"), date_livraison: dateLongue(dans(10)) }],
    ["5. Avis 5 jours après", MODELES.avis(), base],
  ];
  const resultats = [];
  for (const [nom, modele, params] of envois) {
    const r = await envoyerModele({ modele, a: DESTINATAIRE, nomA: client.nom, params, copie: false });
    resultats.push({ nom, modele, envoye: r.envoye });
  }
  return NextResponse.json({ resultats });
}
