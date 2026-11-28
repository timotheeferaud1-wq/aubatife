// Proportions du mannequin selon l'âge (unités du viewBox 300 x 520).
export const LARGEUR = 300;
export const HAUTEUR = 520;

const PROPORTIONS = {
  "6m": { tete: 50, buste: [122, 108], jambes: 105, bras: 92 },
  "12m": { tete: 47, buste: [118, 120], jambes: 140, bras: 104 },
  "2a": { tete: 43, buste: [112, 132], jambes: 172, bras: 116 },
  "4a": { tete: 39, buste: [104, 142], jambes: 205, bras: 128 },
};

export function geometrie(age) {
  const p = PROPORTIONS[age] || PROPORTIONS["12m"];
  const [lB, hB] = p.buste;
  const cx = LARGEUR / 2;
  const total = p.tete * 2 + 4 + hB + p.jambes + 16;
  const haut = (HAUTEUR - total) / 2;

  const teteCy = haut + p.tete;
  const busteHaut = teteCy + p.tete + 4;
  const busteBas = busteHaut + hB;
  const jambeLarg = lB * 0.4;
  const jambesBas = busteBas - 12 + p.jambes;

  return {
    cx, teteCy, rTete: p.tete, lB, hB, busteHaut, busteBas,
    jambeLarg, jambesBas, bras: p.bras,
    // Zones où viennent se poser les vêtements
    zoneHaut: {
      x: cx - lB / 2 - p.bras * 0.55,
      y: busteHaut - 14,
      l: lB + p.bras * 1.1,
      h: hB * 1.3,
    },
    zoneBas: {
      x: cx - lB * 0.56,
      y: busteHaut + hB * 0.62,
      l: lB * 1.12,
      h: jambesBas - (busteHaut + hB * 0.62) - 4,
    },
  };
}
