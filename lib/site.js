// Adresse publique de la boutique : variable SITE_URL si elle existe (nom de domaine), sinon l'adresse Vercel.
export const SITE = (process.env.SITE_URL || "https://aubatife-alpha.vercel.app").replace(/\/$/, "");
