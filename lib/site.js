// Identité du site, utilisée pour le référencement (titres, liens canoniques, sitemap, données structurées).
// L'adresse officielle est aubatife.fr : ohbatife.fr et les adresses vercel.app y renvoient.
export const URL_SITE = "https://aubatife.fr";
export const NOM_SITE = "Aubatifé";
export const SLOGAN = "Vêtements enfant en velours côtelé, cousus main";
export const DESCRIPTION_SITE =
  "Aubatifé coud à la main des vêtements pour enfants de 3 mois à 6 ans : bloomers, pantalons à revers et blouses à collerette en velours côtelé 100 % coton. Fabriqué à la commande, livraison en France incluse.";

// Mettre ici l'adresse du compte Instagram (ex. "https://www.instagram.com/aubatife/") pour afficher le lien.
export const INSTAGRAM = "";

export const absolue = (chemin = "/") =>
  /^https?:\/\//.test(chemin) ? chemin : `${URL_SITE}${chemin.startsWith("/") ? "" : "/"}${chemin}`;

// Adresse propre d'une catégorie : /boutique/bloomers, /boutique/hauts…
export const lienCategorie = (id) => (id ? `/boutique/${id}` : "/boutique");

// Textes de présentation des catégories, utilisés quand la description n'est pas remplie dans le tableau de bord.
export const TEXTES_CATEGORIES = {
  pantalons: "Bloomers bouffants et pantalons baggy en velours côtelé 100 % coton, cousus main pour les enfants de 3 mois à 6 ans. Taille élastiquée et revers qui se déroulent pour suivre la croissance.",
  bloomers: "Le bloomer en velours côtelé, tout rond et tout doux, pour bébé et enfant de 3 mois à 6 ans. Élastiques doux à la taille et aux cuisses, cousu main à la commande, frais de port inclus.",
  "pantalons-velours": "Pantalons baggy en velours côtelé à grosses côtes pour enfant, de 3 mois à 6 ans. Coupe ample pour ramper, grimper et courir, revers cousus qui grandissent avec l'enfant.",
  hauts: "Blouses à collerette en velours et chemises en coton ou en flanelle pour enfant, de 3 mois à 6 ans, cousues main à la commande.",
  blouses: "Blouses à col volanté en velours côtelé ou milleraies pour bébé et enfant, avec fronces sous l'empiècement et boutonnière dans le dos.",
  chemises: "Chemises et chemisettes pour enfant en coton rayé ou en flanelle à carreaux, col officier ou col rond, cousues main.",
  accessoires: "Foulards en double gaze de coton et trousses zippées cousues main, pour compléter une tenue ou glisser dans un cadeau de naissance.",
  foulards: "Foulards en double gaze de coton pour enfant, à nouer autour du cou ou en bandeau dans les cheveux.",
  trousses: "Trousses zippées en vichy de coton, cousues main, pour les crayons, les barrettes ou les petits trésors.",
};

// Métadonnées d'une page : titre, description, lien canonique et aperçu de partage (Open Graph).
export function meta({ titre, description, chemin, image, type = "website" }) {
  return {
    title: titre,
    ...(description && { description }),
    alternates: { canonical: chemin },
    openGraph: {
      type,
      locale: "fr_FR",
      siteName: NOM_SITE,
      url: chemin,
      title: titre ? `${titre} · ${NOM_SITE}` : `${NOM_SITE} · ${SLOGAN}`,
      description: description || DESCRIPTION_SITE,
      images: [image || "/ambiance/accueil-tenues.jpg"],
    },
  };
}

// Données structurées (schema.org) à insérer dans une balise <script type="application/ld+json">.
export const jsonLd = (donnees) => ({ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") });

export const texteCategorie = (c) => c?.description || TEXTES_CATEGORIES[c?.id] || "";
