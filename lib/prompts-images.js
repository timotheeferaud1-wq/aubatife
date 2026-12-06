// Les photos attendues pour chaque produit, et le prompt Gemini pour fabriquer chacune.

export const PHOTOS_ATTENDUES = [
  { role: "packshot", nombre: 1, titre: "Photo produit HD", aide: "Le vêtement seul, à plat, net et lumineux" },
  { role: "detail", nombre: 1, titre: "Détail", aide: "Gros plan sur la matière et les finitions" },
  { role: "porte", nombre: 2, titre: "Porté par un enfant", aide: "Deux photos portées, dans deux ambiances" },
];

const fiche = (p) =>
  `${p.nomComplet} : ${p.accroche.replace(/\.$/, "")}. Couleur ${p.couleurLabel.toLowerCase()}. Matière : ${p.matiere.replace(/\.$/, "")}.`;

const FIDELITE =
  "Reproduis le vêtement de la photo jointe à l'identique : même couleur exacte, même largeur des côtes du velours, mêmes élastiques, mêmes fronces, mêmes revers, mêmes proportions. Ne le redessine pas et n'ajoute aucun motif, logo ou texte.";

export function promptPhoto(p, role, numero = 1) {
  const bloomer = p.categorie === "bloomers";
  switch (role) {
    case "packshot":
      return [
        `Photo produit e-commerce haut de gamme pour Aubatifé, marque française de vêtements enfant cousus main. Pièce : ${fiche(p)}`,
        FIDELITE,
        `Le vêtement est posé bien à plat, défroissé, parfaitement symétrique, vu exactement du dessus, centré avec une marge régulière.${bloomer ? " Montre le bloomer seul, sans collants." : ""}`,
        "Fond uni crème chaud (#F3EBE0), sans couture. Lumière naturelle douce et uniforme, très légère ombre portée. Netteté parfaite sur toute la pièce, aucun flou, aucun vignettage.",
        "Format vertical 4:5. Rendu photo réaliste, pas d'illustration.",
      ].join("\n\n");
    case "detail":
      return [
        `Photo macro de détail pour la fiche produit de ${fiche(p)}`,
        FIDELITE,
        `Cadrage serré sur ${bloomer ? "l'élastique froncé à la taille et le relief des côtes du velours" : "le revers cousu à la cheville et le relief des côtes du velours"}, légèrement en diagonale.`,
        "Lumière naturelle rasante venant de la gauche pour faire ressortir la matière, fond crème. Netteté maximale sur la matière, couleurs fidèles.",
        "Format carré 1:1. Rendu photo réaliste.",
      ].join("\n\n");
    case "porte":
      return numero === 1
        ? [
            `Photo catalogue : ${bloomer ? "une petite fille d'environ 18 mois" : "un petit garçon d'environ 2 ans"}, mignon et souriant, debout de face, en pied, qui porte ${fiche(p)}`,
            FIDELITE,
            `Le reste de la tenue est simple et neutre : ${bloomer ? "un petit haut en coton écru à manches longues, les collants assortis visibles sur la photo jointe" : "une chemise en lin écru, de petits chaussons en cuir camel"}.`,
            "Fond studio uni gris-beige clair, lumière douce de fenêtre, ombres légères. Enfant et vêtements parfaitement nets, arrière-plan net, pas de flou artistique.",
            "Format vertical 4:5. Rendu photo réaliste haut de gamme, aucun texte ni logo.",
          ].join("\n\n")
        : [
            `Photo d'ambiance lifestyle : ${bloomer ? "une petite fille d'environ 18 mois" : "un petit garçon d'environ 2 ans"}, naturel et joyeux, assis par terre en train de jouer avec des cubes en bois, qui porte ${fiche(p)}`,
            FIDELITE,
            "Chambre d'enfant lumineuse et minimaliste, tons bois et lin, grande fenêtre, lumière naturelle chaude de fin d'après-midi.",
            "Le vêtement est bien visible et net. Arrière-plan légèrement adouci seulement, pas de flou marqué.",
            "Format vertical 4:5. Rendu photo réaliste, aucun texte ni logo.",
          ].join("\n\n");
    default:
      return "";
  }
}

// Ce qui manque pour un produit : [{ role, titre, numero }]
export function photosManquantes(p) {
  const manquantes = [];
  PHOTOS_ATTENDUES.forEach((a) => {
    const deja = (p.photos || []).filter((x) => x.role === a.role).length;
    for (let n = deja + 1; n <= a.nombre; n++) manquantes.push({ role: a.role, titre: a.titre, numero: n });
  });
  return manquantes;
}
