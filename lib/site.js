// Adresse publique de la boutique : variable SITE_URL si elle existe (nom de domaine), sinon l'adresse Vercel.
export const SITE = (process.env.SITE_URL || "https://www.aubatife.fr").replace(/\/$/, "");

// Frais de livraison ajoutés à chaque commande (en euros), quel que soit le montant.
export const FRAIS_PORT = 3.99;
export const FRAIS_PORT_TEXTE = "3,99 €";

// Détail d'une commande enregistrée : sous-total des pièces et livraison (total − pièces).
// Les commandes passées avant le 19/12/2026 n'ont pas de frais : livraison = 0 (offerte).
export function detailCommande(c) {
  const sousTotal = Math.round((c?.lignes || []).reduce((s, l) => s + Number(l.prix_unitaire) * l.quantite, 0) * 100) / 100;
  const livraison = Math.max(0, Math.round((Number(c?.total || 0) - sousTotal) * 100) / 100);
  return { sousTotal, livraison, total: Number(c?.total || 0) };
}

// Offre d'ouverture (foulard offert pour 2 pièces) : affichée jusqu'au 31 décembre 2026 inclus, heure de Paris.
export const offreNoelActive = () => Date.now() < Date.parse("2027-01-01T00:00:00+01:00");
