// Catalogue provisoire, à remplacer par tes vraies pièces (ou par Supabase).
const formeHaut = "125,60 165,45 200,65 235,45 275,60 360,130 320,170 285,140 285,310 115,310 115,140 80,170 40,130";
const uri = (s) => "data:image/svg+xml," + encodeURIComponent(s);

const haut = (fond, extra = "") =>
  uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="40 42 320 270"><defs><clipPath id="c"><polygon points="${formeHaut}"/></clipPath></defs><polygon points="${formeHaut}" fill="${fond}"/><g clip-path="url(#c)">${extra}</g></svg>`);
const rayures = Array.from({ length: 14 }, (_, i) => `<rect x="0" y="${70 + i * 18}" width="400" height="8" fill="#2f3e5c"/>`).join("");
const col = `<ellipse cx="180" cy="72" rx="24" ry="16" fill="#fff" stroke="#e3d9cb"/><ellipse cx="220" cy="72" rx="24" ry="16" fill="#fff" stroke="#e3d9cb"/>`;
const bloomer = (c) =>
  uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="80 60 240 210"><rect x="100" y="60" width="200" height="40" fill="${c}" opacity=".85"/><polygon points="100,100 300,100 320,260 210,270 200,200 190,270 80,260" fill="${c}"/></svg>`);
const pantalon = (c) =>
  uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="90 60 220 360"><rect x="100" y="60" width="200" height="35" fill="${c}" opacity=".85"/><polygon points="100,95 300,95 310,420 215,420 200,170 185,420 90,420" fill="${c}"/></svg>`);

export const CATEGORIES = [
  { id: "tout", label: "Toute la collection" },
  { id: "hauts", label: "Les hauts" },
  { id: "bas", label: "Les bas" },
  { id: "accessoires", label: "Les accessoires" },
];

export const PRODUITS = [
  { slug: "t-shirt-rose-poudre", nom: "T-shirt rose poudré", categorie: "hauts", prix: 32, fond: "#f1e3e5", image: haut("#e8aab4"),
    description: "Un t-shirt tout doux en coton bio, coupe ample pour laisser bouger les petits.", tailles: ["6 mois", "12 mois", "2 ans", "4 ans"] },
  { slug: "mariniere", nom: "Marinière", categorie: "hauts", prix: 36, fond: "#e9e1d6", image: haut("#f4efe6", rayures),
    description: "L'indémodable marinière, rayures marine sur fond écru.", tailles: ["12 mois", "2 ans", "4 ans"] },
  { slug: "blouse-col-claudine", nom: "Blouse col Claudine", categorie: "hauts", prix: 42, fond: "#ebe6dd", image: haut("#efe6d8", col),
    description: "Blouse en double gaze, petit col Claudine brodé à la main.", tailles: ["6 mois", "12 mois", "2 ans"] },
  { slug: "bloomer-bleu-ciel", nom: "Bloomer bleu ciel", categorie: "bas", prix: 28, fond: "#dde2e8", image: bloomer("#9ab5d3"),
    description: "Bloomer en lin lavé, taille élastiquée pour un confort parfait.", tailles: ["3 mois", "6 mois", "12 mois"] },
  { slug: "bloomer-vert-sauge", nom: "Bloomer vert sauge", categorie: "bas", prix: 28, fond: "#dfe4dc", image: bloomer("#a9b99d"),
    description: "Le même bloomer, dans un vert sauge très doux.", tailles: ["3 mois", "6 mois", "12 mois"] },
  { slug: "pantalon-sable", nom: "Pantalon sable", categorie: "bas", prix: 38, fond: "#ece4d9", image: pantalon("#cdb592"),
    description: "Pantalon droit en velours fin, revers à la cheville.", tailles: ["12 mois", "2 ans", "4 ans"] },
];

export const produitsDe = (categorie) =>
  !categorie || categorie === "tout" ? PRODUITS : PRODUITS.filter((p) => p.categorie === categorie);
export const produit = (slug) => PRODUITS.find((p) => p.slug === slug);
export const prix = (n) => `${n.toFixed(2).replace(".", ",")} €`;
