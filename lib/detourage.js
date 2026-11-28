// Détourage gratuit dans le navigateur, pour les photos prises sur un fond uni.
// Retire la couleur de fond en partant des bords, puis recadre au plus près du vêtement.

function charger(fichier) {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = ko;
    img.src = URL.createObjectURL(fichier);
  });
}

export async function detourer(fichier, tolerance = 38) {
  const img = await charger(fichier);
  const ratio = Math.min(1, 1200 / Math.max(img.width, img.height));
  const l = Math.round(img.width * ratio);
  const h = Math.round(img.height * ratio);

  const canvas = document.createElement("canvas");
  canvas.width = l;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, l, h);
  const donnees = ctx.getImageData(0, 0, l, h);
  const px = donnees.data;

  // Couleur de fond = moyenne des 4 coins
  const coins = [0, l - 1, (h - 1) * l, h * l - 1];
  const fond = [0, 1, 2].map((c) => coins.reduce((s, i) => s + px[i * 4 + c], 0) / 4);
  const proche = (i) => {
    const dr = px[i * 4] - fond[0], dg = px[i * 4 + 1] - fond[1], db = px[i * 4 + 2] - fond[2];
    return Math.sqrt(dr * dr + dg * dg + db * db) < tolerance;
  };

  // Remplissage depuis tous les bords
  const vu = new Uint8Array(l * h);
  const pile = [];
  for (let x = 0; x < l; x++) pile.push(x, (h - 1) * l + x);
  for (let y = 0; y < h; y++) pile.push(y * l, y * l + l - 1);
  while (pile.length) {
    const i = pile.pop();
    if (vu[i] || !proche(i)) continue;
    vu[i] = 1;
    px[i * 4 + 3] = 0;
    const x = i % l, y = (i / l) | 0;
    if (x > 0) pile.push(i - 1);
    if (x < l - 1) pile.push(i + 1);
    if (y > 0) pile.push(i - l);
    if (y < h - 1) pile.push(i + l);
  }

  // Adoucit le bord du vêtement
  for (let i = 0; i < l * h; i++) {
    if (vu[i]) continue;
    const x = i % l, y = (i / l) | 0;
    if ((x > 0 && vu[i - 1]) || (x < l - 1 && vu[i + 1]) || (y > 0 && vu[i - l]) || (y < h - 1 && vu[i + l])) {
      px[i * 4 + 3] = 140;
    }
  }
  ctx.putImageData(donnees, 0, 0);

  // Recadrage sur la partie visible
  let x0 = l, y0 = h, x1 = 0, y1 = 0;
  for (let i = 0; i < l * h; i++) {
    if (px[i * 4 + 3] === 0) continue;
    const x = i % l, y = (i / l) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 <= x0 || y1 <= y0) throw new Error("Le détourage a tout effacé : essaie sans retirer le fond.");

  const sortie = document.createElement("canvas");
  sortie.width = x1 - x0 + 1;
  sortie.height = y1 - y0 + 1;
  sortie.getContext("2d").drawImage(canvas, x0, y0, sortie.width, sortie.height, 0, 0, sortie.width, sortie.height);

  return new Promise((ok) =>
    sortie.toBlob((blob) => ok(new File([blob], "piece.png", { type: "image/png" })), "image/png")
  );
}
