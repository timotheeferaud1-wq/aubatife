// Photos sur fond transparent (public/detoures/<slug>.webp), montrées sur les cartes et en premier sur la fiche.
// Pour en ajouter une : déposer le fichier, puis ajouter le slug ici. Sans photo détourée, la photo habituelle s'affiche.
const DETOURES = new Set([
  "barboteuse-chambray", "bouffant-anis", "bouffant-brique", "bouffant-ecru",
  "bouffant-fleuri", "bouffant-fuchsia", "bouffant-moutarde", "bouffant-olive",
  "bouffant-pied-de-poule", "bouffant-tartan", "bouffant-tattersall", "bouffant-taupe",
  "bouffant-vert", "bouffant-vichy-bordeaux", "bouffant-vichy-noir", "bouffant-vichy-rouille",
  "bouffant-vichy-vert", "boutons-beige", "chemise-carreaux-chocolat", "chemise-carreaux-tricolore",
  "chemise-rayee-bleue", "chemise-unie-bleu-gris", "collerette-anis", "collerette-camel",
  "collerette-ecru", "collerette-fuchsia", "collerette-rose", "felin-framboise",
  "felin-leopard", "felin-pommes", "felin-rouille", "felin-sauge",
  "flanelle-carreaux", "gaze-framboise", "ourle-anis", "ourle-caramel",
  "ourle-fuchsia", "ourle-taupe", "ourle-terracotta", "ourle-vieux-rose",
  "sac-vichy-chocolat", "trousse-chocolat", "trousse-moutarde",
]);

export const photoDetouree = (slug) => (DETOURES.has(slug) ? `/detoures/${slug}.webp` : null);

// Looks dont le mur a été fondu dans la couleur de la page (accueil)
export const looksDetoures = { "/looks/look-rayures-terracotta.jpg": "/detoures/look-rayures-terracotta.jpg" };
