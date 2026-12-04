// Fabrique un prompt très précis pour Gemini (Nano Banana) à partir des choix du studio.

export const ENFANTS = {
  fille: { fr: "une petite fille", en: "a little girl" },
  garcon: { fr: "un petit garçon", en: "a little boy" },
};

export const AGES = {
  "9m": { fr: "d'environ 9 mois, assis·e par terre, bien stable", en: "about 9 months old, sitting steadily on the floor" },
  "18m": { fr: "d'environ 18 mois, debout", en: "about 18 months old, standing" },
  "2a": { fr: "d'environ 2 ans, debout", en: "about 2 years old, standing" },
  "3a": { fr: "d'environ 3 ans, debout", en: "about 3 years old, standing" },
};

export const POSES = {
  face: { label: "De face, souriant", fr: "de face, souriant naturellement, bras le long du corps", en: "facing the camera, smiling naturally, arms relaxed" },
  marche: { label: "En marche", fr: "en train de marcher vers l'objectif, un pied en avant, l'air joyeux", en: "walking towards the camera, one foot forward, looking happy" },
  jeu: { label: "En train de jouer", fr: "accroupi·e, en train de jouer avec un petit cube en bois, regard concentré", en: "crouching and playing with a small wooden block, focused expression" },
  profil: { label: "Trois-quarts", fr: "de trois-quarts, regard tourné vers le côté, attitude détendue", en: "three-quarter view, looking to the side, relaxed" },
};

export const DECORS = {
  studio: { label: "Studio crème", fr: "fond studio uni crème chaud (#F3EBE0), sol du même ton, sans aucun objet", en: "seamless warm cream studio backdrop (#F3EBE0), matching floor, no props" },
  patere: { label: "Patère en bois", fr: "mur blanc cassé avec une patère en bois clair à trois chevilles, un bonnet en maille marron accroché, parquet clair", en: "off-white wall with a light wooden peg rail with three pegs, a brown knitted beanie hanging, light oak floor" },
  chambre: { label: "Chambre d'enfant", fr: "chambre d'enfant lumineuse et minimaliste, tons bois et lin, grande fenêtre", en: "bright minimalist nursery, wood and linen tones, large window" },
  parc: { label: "Parc en automne", fr: "allée de parc en automne, feuilles mortes dorées au sol, arbres à l'arrière-plan", en: "park path in autumn, golden fallen leaves on the ground, trees in the background" },
};

export const FORMATS = {
  "4:5": { label: "Fiche produit 4:5", fr: "format vertical 4:5, enfant en pied, centré", en: "vertical 4:5 format, full body, centered" },
  "1:1": { label: "Carré 1:1", fr: "format carré 1:1, enfant en pied, centré", en: "square 1:1 format, full body, centered" },
  "9:16": { label: "Story 9:16", fr: "format story vertical 9:16, enfant en pied avec de l'espace au-dessus", en: "vertical 9:16 story format, full body with space above" },
};

const decrire = (p) =>
  `${p.nomComplet} — ${p.accroche.replace(/\.$/, "")}. Couleur : ${p.couleurLabel.toLowerCase()}. Matière : ${p.matiere.replace(/\.$/, "")}.`;

export function construirePrompt(c, produits) {
  const choisis = c.pieces.map((s) => produits.find((p) => p.slug === s)).filter(Boolean);
  const imagesJointes = choisis.map((p, i) => ({ numero: i + 1, produit: p }));
  let n = imagesJointes.length;
  const refMannequin = c.memeEnfant ? ++n : null;

  const enfant = `${ENFANTS[c.enfant].fr} ${AGES[c.age].fr}`;
  const lignesTenue = [
    ...imagesJointes.map(({ numero, produit }) => `- Image ${numero} : ${decrire(produit)}`),
    ...c.libres.filter((l) => l.trim()).map((l) => `- Pièce à créer (pas de photo) : ${l.trim()}. Style simple et artisanal, cohérent avec le reste de la tenue.`),
  ];

  const fr = [
    "Photo de catalogue professionnelle pour Ohbatifé, une marque française de vêtements pour enfants cousus main en velours côtelé.",
    "",
    `SUJET : ${enfant}, ${POSES[c.pose].fr}. Enfant mignon, naturel et joyeux, ${c.cheveux.trim() ? `cheveux ${c.cheveux.trim()}, ` : ""}habillé de façon complète et adaptée à son âge. Photo en pied.`,
    refMannequin ? `Il s'agit du MÊME enfant que sur l'image ${refMannequin} : même visage, même coiffure, même carnation.` : null,
    "",
    "TENUE (à reproduire très fidèlement) :",
    ...lignesTenue,
    c.chaussures.trim() ? `- Aux pieds : ${c.chaussures.trim()}, sans aucune marque visible.` : "- Aux pieds : chaussons en cuir souple marron, sans marque visible.",
    "Garde EXACTEMENT les couleurs, la largeur des côtes du velours, les élastiques, les fronces, les revers et les proportions des vêtements des photos jointes. Le vêtement tombe naturellement sur l'enfant, avec des plis réalistes. N'ajoute aucun autre vêtement, motif ou accessoire.",
    "",
    `DÉCOR : ${DECORS[c.decor].fr}.`,
    "LUMIÈRE : lumière naturelle douce venant d'une fenêtre sur la gauche, ombres légères, couleurs chaudes et fidèles.",
    `CADRAGE : ${FORMATS[c.format].fr}. Photo nette de la tête aux pieds, vêtements parfaitement nets, arrière-plan net ou très légèrement adouci, sans flou artistique marqué, sans vignettage. Rendu photo réaliste haut de gamme (objectif 85 mm, f/5.6).`,
    "",
    "À ÉVITER : texte, logo, filigrane, cadre, effet illustration ou 3D, peau trop lissée, mains ou pieds déformés, vêtements différents des photos.",
  ].filter((l) => l !== null).join("\n");

  const en = [
    "Professional catalogue photo for Ohbatifé, a French brand of handmade corduroy clothing for children.",
    "",
    `SUBJECT: ${ENFANTS[c.enfant].en} ${AGES[c.age].en}, ${POSES[c.pose].en}. Cute, natural, happy child, ${c.cheveux.trim() ? `${c.cheveux.trim()} hair, ` : ""}fully and age-appropriately dressed. Full-body shot.`,
    refMannequin ? `This is the SAME child as in image ${refMannequin}: same face, same hairstyle, same skin tone.` : null,
    "",
    "OUTFIT (reproduce very faithfully):",
    ...imagesJointes.map(({ numero, produit }) => `- Image ${numero}: ${produit.nomComplet} — ${produit.couleurLabel.toLowerCase()} — see attached photo.`),
    ...c.libres.filter((l) => l.trim()).map((l) => `- Piece to create (no photo): ${l.trim()}. Simple handmade style matching the outfit.`),
    c.chaussures.trim() ? `- Shoes: ${c.chaussures.trim()}, no visible brand.` : "- Shoes: soft brown leather baby moccasins, no visible brand.",
    "Keep EXACTLY the colours, corduroy wale width, elastic gathers, cuffs and proportions of the garments in the attached photos. Natural drape with realistic folds. Do not add any other garment, pattern or accessory.",
    "",
    `SETTING: ${DECORS[c.decor].en}.`,
    "LIGHT: soft natural window light from the left, gentle shadows, warm true-to-life colours.",
    `FRAMING: ${FORMATS[c.format].en}. Sharp from head to toe, garments in crisp focus, background sharp or only very slightly soft, no heavy bokeh, no vignette. High-end photorealistic look (85mm lens, f/5.6).`,
    "",
    "AVOID: text, logo, watermark, border, illustration or 3D look, over-smoothed skin, distorted hands or feet, garments different from the photos.",
  ].filter((l) => l !== null).join("\n");

  return { fr, en, imagesJointes, refMannequin };
}

// ---------- Mode « flat-lay » (lookbook à plat, sans enfant) ----------
export const FONDS = {
  creme: "crème", sable: "sable", "gris-chaud": "gris chaud", blanc: "blanc", "rose-poudre": "rose poudré",
  "vert-sauge": "vert sauge", "bleu-brume": "bleu brume", "ocre-doux": "ocre doux",
};
export const FORMATS_PLAT = { "3:2": "paysage 3:2", "4:5": "portrait 4:5", "1:1": "carré 1:1", "9:16": "story 9:16" };

export function construirePromptPlat(c, produits) {
  const choisis = c.pieces.map((s) => produits.find((p) => p.slug === s)).filter(Boolean);
  const imagesJointes = choisis.map((p, i) => ({ numero: i + 1, produit: p }));
  const bas = imagesJointes.filter(({ produit }) => produit.famille === "pantalons");
  const pantalon = bas.find(({ produit }) => produit.categorie !== "bloomers");
  const bloomer = bas.find(({ produit }) => produit.categorie === "bloomers");
  const autres = imagesJointes.filter((x) => x !== pantalon && x !== bloomer);
  const inspi = c.inspiration.trim();

  const placement = [];
  if (inspi || autres.length) placement.push(`À gauche : ${[...autres.map(({ numero, produit }) => `${produit.nomComplet} (image ${numero})`), inspi].filter(Boolean).join(", ")}, dépliés bien à plat.`);
  if (pantalon) placement.push(`Au centre, en grand et vu de face : le pantalon de l'image ${pantalon.numero}.`);
  if (bloomer) placement.push(`${pantalon ? "À droite en haut" : "Au centre"} : le bloomer de l'image ${bloomer.numero}, présenté SANS collants ni jambes.`);
  if (c.avecChaussures) placement.push(`${pantalon || bloomer ? "À droite en bas" : "En bas"} : ${c.chaussures.trim() || "une paire de petites chaussures enfant en cuir souple ton camel"}, en paire, vue 3/4, sans aucune marque visible.`);

  const texte = [
    "Photo de produit à plat (flat-lay) pour Ohbatifé, marque française de vêtements enfant cousus main en velours côtelé. AUCUN enfant, mannequin ni corps.",
    "",
    "MES PIÈCES (photos jointes, à reproduire à l'identique) :",
    ...imagesJointes.map(({ numero, produit }) => `- Image ${numero} : ${produit.nomComplet}. ${produit.accroche}`),
    "Règle d'or : garde EXACTEMENT la forme, le volume, la largeur des côtes du velours, les élastiques, les fronces, les revers, les proportions et la couleur de mes pièces. Ne les redessine pas. Ignore les collants, mains ou décors visibles sur les photos.",
    "",
    "COMPOSITION :",
    ...placement,
    "Espacement régulier, beaucoup d'air autour des pièces, vue du dessus.",
    "",
    `FOND : uni ${FONDS[c.fond]}, sans couture. Lumière douce et uniforme, ombres légères sous les pièces, couleurs fidèles, matière bien nette (aucun flou, aucun vignettage). Rendu catalogue haut de gamme.`,
    `FORMAT : ${FORMATS_PLAT[c.formatPlat]}.`,
    "",
    "INTERDITS : texte, logo, filigrane, cintres, enfant, accessoires superflus, modification de mes pièces.",
  ].join("\n");

  return { fr: texte, en: texte, imagesJointes, refMannequin: null };
}

// ---------- Mode « profil photo » : habiller le même enfant, pièce par pièce ----------
export function construirePromptProfil(c, produits, profils) {
  const profil = profils.find((p) => p.id === c.profil) || profils[0];
  const p = produits.find((x) => x.slug === c.pieces[0]);
  if (!profil || !p) {
    return { fr: "Choisis un profil et UNE pièce de la boutique pour obtenir le prompt.", en: "", imagesJointes: [], refMannequin: null, imageBase: profil?.image };
  }
  const zone = p.famille === "hauts" ? "haut" : "bas";
  const quoi = zone === "haut" ? "le haut (la partie au-dessus de la taille)" : "le bas (pantalon ou bloomer, sous la taille)";
  const texte = [
    "Retouche photo, pas une nouvelle photo.",
    "",
    `Image 1 : photo de référence de ${profil.nom}. Image 2 : ${p.nomComplet} (${p.accroche.replace(/\.$/, "")}, couleur ${p.couleurLabel.toLowerCase()}).`,
    "",
    `Modifie UNIQUEMENT ${quoi} : l'enfant de l'image 1 porte maintenant le vêtement de l'image 2.`,
    "Tout le reste doit rester STRICTEMENT identique à l'image 1 : même enfant, même visage, même coiffure, même pose, même position des bras et des pieds, même cadrage au pixel près, même fond, même lumière, mêmes chaussures" + (zone === "bas" ? ", même haut." : ", même pantalon."),
    zone === "bas" && p.categorie === "bloomers" ? "Le bloomer est porté avec les collants assortis visibles sur l'image 2." : null,
    `Reproduis fidèlement le vêtement : couleur, largeur des côtes du velours, élastiques, fronces${p.categorie === "bloomers" ? "" : ", revers"}. Plis naturels.`,
    "Garde la même taille d'image et le même format que l'image 1. Aucun texte, aucun logo.",
  ].filter(Boolean).join("\n");
  return { fr: texte, en: texte, imagesJointes: [{ numero: 2, produit: p }], refMannequin: null, imageBase: profil.image, zone, profil };
}
