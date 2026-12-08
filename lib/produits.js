// Catalogue Aubatifé. Pour ajouter une pièce : copier un bloc, changer les infos et les photos.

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

// Nom complet d'une pièce : « La Chemise rayée » + « Rayures bleu et blanc » donne « La Chemise rayée bleu et blanc »
// (le premier mot de la couleur est retiré s'il répète un mot du nom).
const racine = (m) => m.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().slice(0, 3);
export function nomAvecCouleur(nom, couleur = "") {
  const mots = couleur.trim().split(/\s+/);
  const repete = mots.length > 1 && nom.split(/\s+/).some((m) => m.length > 3 && racine(m) === racine(mots[0]));
  return `${nom} ${(repete ? mots.slice(1) : mots).join(" ").toLowerCase()}`.trim();
}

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
  { modele: "ourle", couleur: "olive", images: [P("pantalons-trio.jpg")], nouveau: true },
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

export const memeModele = (liste, p) => liste.filter((x) => x.modele === p.modele);

// Suggestions pour composer une tenue : un bas va avec un haut, etc.
const ACCORDS = { pantalons: ["hauts", "accessoires"], hauts: ["pantalons", "accessoires"], accessoires: ["hauts", "pantalons"] };
export const pourCompleter = (liste, p, n = 4) =>
  (ACCORDS[p.famille] || []).flatMap((f) => liste.filter((x) => x.famille === f)).slice(0, n);

export function filtrer(liste, { famille = "tout", type, couleur, tri = "vedette" } = {}) {
  let r = liste.filter((p) =>
    (famille === "tout" || p.famille === famille) && (!type || p.categorie === type) && (!couleur || p.couleur === couleur));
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
