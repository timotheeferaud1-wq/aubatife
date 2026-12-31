// Catalogue Aubatifé. Pour ajouter une pièce : copier un bloc, changer les infos et les photos.
// « La Chemise vichy » + « Vichy marron » donne « La Chemise vichy marron », sans répéter le mot.
export function nomAvecCouleur(nom, couleur) {
  const c = String(couleur || "").toLowerCase().trim();
  const dernier = String(nom).trim().split(" ").pop().toLowerCase();
  return `${nom} ${c.startsWith(dernier + " ") ? c.slice(dernier.length + 1) : c}`.trim();
}

const P = (f) => `/produits/${f}`;
const A = (f) => `/ambiance/${f}`;

export const TAILLES = ["3 mois", "6 mois", "12 mois", "18 mois", "2 ans", "3 ans"];

export const GUIDE_TAILLES = [
  ["3 mois", "60 cm"], ["6 mois", "67 cm"], ["12 mois", "74 cm"],
  ["18 mois", "81 cm"], ["2 ans", "86 cm"], ["3 ans", "94 cm"],
  ["4 ans", "102 cm"], ["5 ans", "108 cm"], ["6 ans", "114 cm"], ["8 ans", "126 cm"], ["10 ans", "138 cm"],
];

// Familles et types (copie de secours de la table "categories" de Supabase)
export const CATEGORIES_SECOURS = [
  { id: "pantalons", nom: "Pantalons", parent: null, ordre: 1 },
  { id: "hauts", nom: "Hauts", parent: null, ordre: 2 },
  { id: "accessoires", nom: "Accessoires", parent: null, ordre: 3 },
  { id: "bloomers", nom: "Bloomers", parent: "pantalons", ordre: 1 },
  { id: "pantalons-velours", nom: "Pantalons velours", parent: "pantalons", ordre: 2 },
  { id: "blouses", nom: "Blouses", parent: "hauts", ordre: 1 },
  { id: "foulards", nom: "Foulards", parent: "accessoires", ordre: 1 },
];

export const familles = (categories) => categories.filter((c) => !c.parent).sort((a, b) => a.ordre - b.ordre);
export const typesDe = (categories, familleId) =>
  categories.filter((c) => c.parent === familleId).sort((a, b) => a.ordre - b.ordre);
export const categorie = (categories, id) => categories.find((c) => c.id === id);
export const familleDe = (categories, typeId) => categorie(categories, typeId)?.parent || typeId;

// Les modèles : chaque modèle existe en plusieurs couleurs.
const MODELES = {
  bouffant: {
    nom: "Le Bloomer velours côtelé",
    categorie: "bloomers",
    prix: 33,
    accroche: "Bloomer en velours côtelé et ses collants côtelés assortis.",
    description:
      "Notre bloomer star : un volume tout rond, des élastiques doux à la taille et aux cuisses, et une paire de collants côtelés choisie pour aller avec. L'ensemble parfait pour l'automne, du parc aux grandes occasions.",
    matiere: "Velours côtelé 100 % coton, collants coton côtelé.",
    tailles: ["3 mois", "6 mois", "12 mois", "18 mois", "2 ans"],
  },
  ourle: {
    nom: "Le Pantalon baggy en velours côtelé",
    categorie: "pantalons-velours",
    prix: 34,
    accroche: "Pantalon sarouel en velours côtelé, revers cousus.",
    description:
      "Une coupe ample et confortable qui laisse toute liberté pour ramper, grimper et courir. La taille est élastiquée et les revers se déroulent pour suivre la croissance : il dure plus longtemps.",
    matiere: "Velours côtelé 100 % coton, grosses côtes.",
    tailles: TAILLES,
  },
  collerette: {
    nom: "La Collerette",
    categorie: "blouses",
    prix: 39,
    accroche: "Blouse en velours fin, col volanté et manches longues.",
    description:
      "Un petit col qui ondule, des fronces sous l'empiècement et une boutonnière dans le dos : la blouse douce et un brin chic qui s'accorde avec tous nos bas.",
    matiere: "Velours milleraies 100 % coton.",
    tailles: ["6 mois", "12 mois", "18 mois", "2 ans", "3 ans"],
  },
  felin: {
    nom: "Le Foulard Félin",
    categorie: "foulards",
    prix: 19.8,
    accroche: "Foulard en double gaze de coton, imprimé tacheté.",
    description:
      "À nouer autour du cou ou en bandeau dans les cheveux. Léger, tout doux, il apporte la touche sauvage à une tenue unie.",
    matiere: "Double gaze 100 % coton.",
    tailles: ["Taille unique"],
  },
};

const COULEURS = {
  olive: { label: "Olive", hex: "#6b7340" },
  moutarde: { label: "Moutarde", hex: "#c0812f" },
  taupe: { label: "Taupe", hex: "#a39484" },
  brique: { label: "Brique", hex: "#b3442f" },
  terracotta: { label: "Terracotta", hex: "#b5503a" },
  caramel: { label: "Caramel", hex: "#b77a3c" },
  fuchsia: { label: "Fuchsia", hex: "#c8449a" },
  camel: { label: "Camel", hex: "#9a6f2e" },
  leopard: { label: "Tacheté", hex: "#7d746c" },
};

const VARIANTES = [
  { modele: "bouffant", couleur: "olive", images: [P("bloomer-olive-solo.jpg"), A("bloomers-collection.jpg")], nouveau: true },
  { modele: "bouffant", couleur: "moutarde", images: [P("bloomer-moutarde-solo.jpg"), A("bloomers-collection.jpg")] },
  { modele: "bouffant", couleur: "taupe", images: [P("bloomer-taupe-solo.jpg"), A("ambiance-bloomer-taupe.jpg"), A("bloomers-collection.jpg")] },
  { modele: "bouffant", couleur: "brique", images: [P("bloomer-brique-solo.jpg"), P("velours-brique-detail.jpg"), A("bloomers-collection.jpg")], nouveau: true },
  { modele: "ourle", couleur: "terracotta", images: [P("pantalon-terracotta-2.jpg"), P("pantalons-trio.jpg")] },
  { modele: "ourle", couleur: "caramel", images: [P("pantalon-caramel-net.jpg"), P("pantalons-trio.jpg")] },
  { modele: "ourle", couleur: "taupe", images: [P("pantalon-taupe-net.jpg"), P("pantalons-trio.jpg")] },
  { modele: "ourle", couleur: "fuchsia", images: [P("pantalon-fuchsia-net.jpg"), A("tenue-blouse-fuchsia.jpg")], nouveau: true },
  { modele: "collerette", couleur: "camel", images: [P("blouse-camel-net.jpg"), A("tenue-blouse-fuchsia.jpg")], nouveau: true },
  { modele: "felin", couleur: "leopard", images: [P("foulard-leopard-net.jpg"), A("tenue-blouse-fuchsia.jpg")] },
];

// Catalogue de secours : utilisé seulement si Supabase ne répond pas.
export const PRODUITS = VARIANTES.map((v, ordre) => {
  const m = MODELES[v.modele];
  const c = COULEURS[v.couleur];
  return {
    ...m,
    ...v,
    ordre,
    slug: `${v.modele}-${v.couleur}`,
    famille: familleDe(CATEGORIES_SECOURS, m.categorie),
    nomComplet: nomAvecCouleur(m.nom, c.label),
    couleurLabel: c.label,
    couleurHex: c.hex,
  };
});

export const couleursDispo = (liste) => {
  const vues = new Map();
  liste.forEach((p) => { if (!vues.has(p.couleur)) vues.set(p.couleur, { id: p.couleur, label: p.couleurLabel, hex: p.couleurHex }); });
  return [...vues.values()];
};

// ---------- Familles de couleurs et motifs (filtres de la boutique) ----------
// Une vraie couleur (« olive ») reste utilisable dans l'adresse ; les filtres affichés, eux, regroupent les nuances proches.
export const FAMILLES_COULEURS = [
  { id: "verts", label: "Verts", hex: "#6b7540", couleurs: ["olive", "sauge", "vert", "anis", "vichy-vert", "tartan"] },
  { id: "jaunes", label: "Jaunes et camel", hex: "#b9822c", couleurs: ["moutarde", "camel", "caramel", "anis", "vichy-moutarde"] },
  { id: "rouges", label: "Rouges et terracotta", hex: "#b04a33", couleurs: ["brique", "terracotta", "rouille", "carreaux-rouille", "carreaux-prune", "pied-de-poule", "pommes"] },
  { id: "roses", label: "Roses", hex: "#d07a98", couleurs: ["fuchsia", "rose", "vieux-rose", "framboise", "fleuri"] },
  { id: "neutres", label: "Neutres", hex: "#d9cdb8", couleurs: ["taupe", "ecru", "beige", "leopard", "chocolat", "vichy-chocolat", "vichy-noir", "carreaux"] },
  { id: "bleus", label: "Bleus", hex: "#7488b4", couleurs: ["bleue", "bleu-gris", "chambray"] },
];
export const MOTIFS = [
  { id: "carreaux-vichy", label: "Vichy et carreaux", modele: "chocolat", couleurs: ["chocolat", "vichy-chocolat", "vichy-noir", "vichy-vert", "vichy-moutarde", "carreaux", "carreaux-rouille", "carreaux-prune", "carreaux-tricolore", "tricolore", "tartan", "pied-de-poule"] },
  { id: "rayures", label: "Rayures", modele: "bleue", couleurs: ["bleue"] },
  { id: "imprimes", label: "Fleurs et imprimés", modele: "fleuri", couleurs: ["fleuri", "pommes", "leopard"] },
];

// Une couleur ajoutée plus tard dans l'admin et absente des listes rejoint la famille la plus proche de sa teinte.
function familleDeTeinte(hex) {
  const n = parseInt(String(hex || "").replace("#", ""), 16);
  if (Number.isNaN(n)) return "neutres";
  const [r, v, b] = [n >> 16, (n >> 8) & 255, n & 255].map((x) => x / 255);
  const max = Math.max(r, v, b), min = Math.min(r, v, b), d = max - min;
  if (d < 0.14) return "neutres";
  const t = (max === r ? ((v - b) / d + 6) % 6 : max === v ? (b - r) / d + 2 : (r - v) / d + 4) * 60;
  if (t >= 300 || (t < 20 && max > 0.75)) return t >= 300 && t < 350 ? "roses" : "rouges";
  return t < 28 ? "rouges" : t < 58 ? "jaunes" : t < 170 ? "verts" : t < 265 ? "bleus" : "roses";
}
const CONNUES = new Set([...FAMILLES_COULEURS, ...MOTIFS].flatMap((g) => g.couleurs));
export function aCouleur(p, filtre) {
  if (p.couleur === filtre) return true;
  const groupe = [...FAMILLES_COULEURS, ...MOTIFS].find((g) => g.id === filtre);
  if (!groupe) return false;
  return groupe.couleurs.includes(p.couleur) || (!CONNUES.has(p.couleur) && familleDeTeinte(p.couleurHex) === groupe.id);
}

// Pastilles : les vichy, rayures, fleurs… sont dessinés comme le tissu, les unis gardent leur couleur.
const carreaux = (c, fond, pas = 4) => `repeating-linear-gradient(90deg, ${c} 0 ${pas}px, transparent ${pas}px ${pas * 2}px), repeating-linear-gradient(0deg, ${c} 0 ${pas}px, transparent ${pas}px ${pas * 2}px), ${fond}`;
const quadrillage = (a, b, fond, pas = 6) => `repeating-linear-gradient(90deg, ${a} 0 1px, transparent 1px ${pas}px), repeating-linear-gradient(0deg, ${b} 0 1px, transparent 1px ${pas}px), ${fond}`;
const pois = (liste, fond) => `${liste.map(([x, y, c, r]) => `radial-gradient(circle at ${x}% ${y}%, ${c} 0 ${r}%, transparent ${r + 3}%)`).join(", ")}, ${fond}`;
const TISSUS = {
  chocolat: carreaux("rgba(69, 45, 40, .62)", "#f3ede3"),
  "vichy-chocolat": carreaux("rgba(69, 45, 40, .62)", "#f3ede3"),
  "vichy-noir": carreaux("rgba(38, 36, 40, .6)", "#efe9de", 3),
  "vichy-vert": carreaux("rgba(140, 150, 40, .6)", "#f6f4ea", 3),
  "vichy-moutarde": carreaux("rgba(178, 112, 38, .62)", "#f6f0e6"),
  "carreaux-prune": carreaux("rgba(120, 40, 60, .62)", "#c39a3a", 3),
  "carreaux-rouille": `repeating-linear-gradient(90deg, rgba(178, 74, 48, .75) 0 3px, transparent 3px 6px, rgba(70, 74, 78, .65) 6px 9px, transparent 9px 12px), repeating-linear-gradient(0deg, rgba(178, 74, 48, .55) 0 3px, transparent 3px 6px, rgba(70, 74, 78, .5) 6px 9px, transparent 9px 12px), #f1ebe1`,
  carreaux: quadrillage("#c79a92", "#8fa6bd", "#f6f1e6"),
  tricolore: quadrillage("#b04450", "#46557e", "#f8f5f0", 5),
  "carreaux-tricolore": quadrillage("#b04450", "#46557e", "#f3eeee", 5),
  tartan: `repeating-linear-gradient(90deg, rgba(28, 66, 52, .8) 0 5px, transparent 5px 10px), repeating-linear-gradient(0deg, rgba(24, 34, 48, .65) 0 5px, transparent 5px 10px), #eeeae0`,
  "pied-de-poule": carreaux("rgba(196, 40, 60, .6)", "#f8ecec", 2),
  bleue: "repeating-linear-gradient(90deg, #5b76ae 0 2px, #f4f2f0 2px 4px)",
  fleuri: pois([[28, 32, "#c8488e", 12], [68, 26, "#8c6bb8", 12], [48, 68, "#c8488e", 13], [82, 70, "#7d8a52", 8]], "#e9dcea"),
  pommes: pois([[30, 30, "#d2432c", 14], [70, 42, "#e07a2c", 13], [42, 74, "#cf6a94", 13]], "#f6f0e2"),
  leopard: pois([[28, 28, "#2e2622", 12], [70, 40, "#2e2622", 14], [40, 74, "#2e2622", 12]], "#b7988a"),
};
export const fondPastille = (couleur, hex) => TISSUS[couleur] || hex;

export const memeModele = (liste, p) => liste.filter((x) => x.modele === p.modele);

// Suggestions pour composer une tenue : un bas va avec un haut, etc.
const ACCORDS = { pantalons: ["hauts", "accessoires"], hauts: ["pantalons", "accessoires"], accessoires: ["hauts", "pantalons"] };
export const pourCompleter = (liste, p, n = 4) =>
  (ACCORDS[p.famille] || []).flatMap((f) => liste.filter((x) => x.famille === f)).slice(0, n);

export function filtrer(liste, { famille = "tout", type, couleur, tri = "vedette" } = {}) {
  let r = liste.filter((p) =>
    (famille === "tout" || p.famille === famille) && (!type || p.categorie === type) && (!couleur || aCouleur(p, couleur)));
  if (tri === "prix-asc") r = [...r].sort((a, b) => a.prix - b.prix);
  if (tri === "prix-desc") r = [...r].sort((a, b) => b.prix - a.prix);
  if (tri === "nouveautes") r = [...r].sort((a, b) => Number(!!b.nouveau) - Number(!!a.nouveau));
  return r;
}

export const prix = (n) => `${Number(n).toFixed(2).replace(".", ",")} €`;

// Lookbook de secours (copie de la table "looks" de Supabase)
export const LOOKS_SECOURS = [];

// Profils photo de secours (copie des tables "profils" et "profil_poses")
export const PROFILS_SECOURS = [];
