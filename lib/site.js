// Adresse publique de la boutique : variable SITE_URL si elle existe (nom de domaine), sinon l'adresse Vercel.
export const SITE = (process.env.SITE_URL || "https://www.aubatife.fr").replace(/\/$/, "");

// Offre d'ouverture (foulard offert pour 2 pièces) : affichée jusqu'au 31 décembre 2026 inclus, heure de Paris.
export const offreNoelActive = () => Date.now() < Date.parse("2027-01-01T00:00:00+01:00");
