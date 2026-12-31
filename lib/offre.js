import { offreNoelActive } from "./site.js";

// Offre « pour 2 pièces achetées, un foulard offert » : même calcul sur l'accueil, dans le panier et au paiement.
// lignes : [{ categorie, prix, quantite }]. Renvoie l'indice de la ligne dont UN foulard est offert, ou -1.
// Il faut au moins 2 pièces en plus du foulard offert ; un seul foulard offert par commande, le moins cher.
export function indiceFoulardOffert(lignes, active = offreNoelActive()) {
  if (!active || lignes.reduce((n, l) => n + l.quantite, 0) < 3) return -1;
  let choix = -1;
  lignes.forEach((l, i) => { if (l.categorie === "foulards" && (choix < 0 || l.prix < lignes[choix].prix)) choix = i; });
  return choix;
}

// Raccourci pour une tenue (une pièce de chaque) : slug du foulard offert et total à payer
export function tarifTenue(pieces) {
  const i = indiceFoulardOffert(pieces.map((p) => ({ categorie: p.categorie, prix: p.prix, quantite: 1 })));
  return { offert: pieces[i]?.slug ?? null, total: pieces.reduce((s, p, k) => s + (k === i ? 0 : p.prix), 0) };
}
