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

// Identifiant anonyme du navigateur, pour compter les visiteurs distincts qui ajoutent au panier
function visiteur() {
  try {
    let id = localStorage.getItem("aubatife-visiteur");
    if (!id) { id = crypto.randomUUID(); localStorage.setItem("aubatife-visiteur", id); }
    return id;
  } catch { return null; }
}

// Prévient le serveur de l'ajout (statistiques du tableau de bord), sans bloquer le visiteur
function signalerAjout(slug, taille, quantite, source) {
  try {
    const corps = JSON.stringify({ slug, taille, quantite, source, visiteur: visiteur() });
    if (!navigator.sendBeacon?.("/api/panier", new Blob([corps], { type: "text/plain" }))) {
      fetch("/api/panier", { method: "POST", headers: { "Content-Type": "application/json" }, body: corps, keepalive: true }).catch(() => {});
    }
  } catch {}
}

export function ajouterAuPanier(slug, taille, quantite = 1, source = "fiche") {
  signalerAjout(slug, taille, quantite, source);
  const lignes = lirePanier();
  const ligne = lignes.find((l) => l.slug === slug && l.taille === taille);
  if (ligne) ligne.quantite += quantite;
  else lignes.push({ slug, taille, quantite });
  ecrirePanier(lignes);
}
