// Panier gardé dans le navigateur du visiteur (en attendant le paiement en ligne).
const CLE = "aubatife-panier";

export function lirePanier() {
  try {
    return JSON.parse(localStorage.getItem(CLE)) || [];
  } catch {
    return [];
  }
}

export function ecrirePanier(lignes) {
  try {
    localStorage.setItem(CLE, JSON.stringify(lignes));
  } catch {}
}

export function ajouterAuPanier(slug, taille, quantite = 1) {
  const lignes = lirePanier();
  const ligne = lignes.find((l) => l.slug === slug && l.taille === taille);
  if (ligne) ligne.quantite += quantite;
  else lignes.push({ slug, taille, quantite });
  ecrirePanier(lignes);
}
