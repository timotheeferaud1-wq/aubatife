// Panier gardé dans le navigateur du visiteur. À la validation, il part en demande de commande (mail + tableau de bord).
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
  // Prévient l'entête pour mettre à jour le compteur du panier
  if (typeof window !== "undefined") window.dispatchEvent(new Event("panier-maj"));
}

export const nombreArticles = () => lirePanier().reduce((s, l) => s + l.quantite, 0);

export function ajouterAuPanier(slug, taille, quantite = 1) {
  const lignes = lirePanier();
  const ligne = lignes.find((l) => l.slug === slug && l.taille === taille);
  if (ligne) ligne.quantite += quantite;
  else lignes.push({ slug, taille, quantite });
  ecrirePanier(lignes);
}
