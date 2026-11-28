// Outils pour composer des looks : nuances de couleur et associations qui vont bien ensemble.

export function nuance(hex, quantite) {
  const n = parseInt(hex.replace("#", ""), 16);
  const canal = (d) => Math.max(0, Math.min(255, Math.round(((n >> d) & 255) * (1 + quantite))));
  return `#${[16, 8, 0].map((d) => canal(d).toString(16).padStart(2, "0")).join("")}`;
}

// Couleurs qui s'accordent bien entre elles (palette automne de l'atelier)
const ACCORDS_COULEURS = {
  camel: ["fuchsia", "olive", "taupe", "brique", "terracotta"],
  olive: ["camel", "moutarde", "taupe", "leopard"],
  moutarde: ["olive", "taupe", "camel", "leopard"],
  taupe: ["camel", "moutarde", "olive", "brique", "leopard"],
  brique: ["taupe", "camel", "leopard"],
  terracotta: ["camel", "taupe", "leopard"],
  caramel: ["olive", "taupe", "leopard"],
  fuchsia: ["camel", "leopard"],
  leopard: ["olive", "taupe", "moutarde", "camel", "brique", "terracotta", "caramel", "fuchsia"],
};
const vaAvec = (a, b) => !a || !b || (ACCORDS_COULEURS[a.couleur] || []).includes(b.couleur) || (ACCORDS_COULEURS[b.couleur] || []).includes(a.couleur);
const hasard = (l) => l[Math.floor(Math.random() * l.length)];

export const SLOTS = [
  { id: "haut", famille: "hauts", label: "Haut", facultatif: true },
  { id: "bas", famille: "pantalons", label: "Bas", facultatif: false },
  { id: "accessoire", famille: "accessoires", label: "Accessoire", facultatif: true },
];

// Propose un look harmonieux, en gardant éventuellement une pièce imposée.
export function proposerLook(produits, impose) {
  const de = (f) => produits.filter((p) => p.famille === f);
  const look = { haut: null, bas: null, accessoire: null };
  if (impose) look[SLOTS.find((s) => s.famille === impose.famille)?.id || "bas"] = impose;

  if (!look.bas) look.bas = hasard(de("pantalons").filter((p) => vaAvec(p, look.haut)).length ? de("pantalons").filter((p) => vaAvec(p, look.haut)) : de("pantalons"));
  if (!look.haut && de("hauts").length) {
    const ok = de("hauts").filter((p) => vaAvec(p, look.bas));
    look.haut = ok.length ? hasard(ok) : null;
  }
  if (!look.accessoire && de("accessoires").length && Math.random() > 0.4) {
    const ok = de("accessoires").filter((p) => vaAvec(p, look.bas) && vaAvec(p, look.haut));
    look.accessoire = ok.length ? hasard(ok) : null;
  }
  return look;
}
