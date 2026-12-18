import { chargerCatalogue } from "@/lib/catalogue";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

// Date de dernière modification des pages fixes (à avancer quand on change leur texte)
const PAGES = { "": "2026-12-18", "/boutique": "2026-12-18", "/lookbook": "2026-12-18", "/qui-suis-je": "2026-12-18", "/contact": "2026-12-18", "/cgv": "2026-12-18", "/mentions-legales": "2026-12-09" };
const CATEGORIES = [["pantalons"], ["pantalons", "bloomers"], ["pantalons", "pantalons-velours"], ["hauts"], ["hauts", "blouses"], ["hauts", "chemises"], ["accessoires"], ["accessoires", "foulards"], ["accessoires", "trousses"]];

export default async function sitemap() {
  const { produits } = await chargerCatalogue();
  // Une catégorie change quand un de ses produits change
  const plusRecent = (filtre) => produits.filter(filtre).map((p) => p.majLe).filter(Boolean).sort().pop() || "2026-12-18";
  return [
    ...Object.entries(PAGES).map(([p, date]) => ({ url: `${SITE}${p}`, lastModified: date, changeFrequency: "weekly", priority: p === "" ? 1 : 0.6 })),
    ...CATEGORIES.map(([famille, type]) => ({
      url: `${SITE}/boutique?famille=${famille}${type ? `&amp;type=${type}` : ""}`,
      lastModified: plusRecent((p) => p.famille === famille && (!type || p.categorie === type)),
      changeFrequency: "weekly",
      priority: 0.7,
    })),
    ...produits.map((p) => ({ url: `${SITE}/boutique/${p.slug}`, lastModified: p.majLe || "2026-12-18", changeFrequency: "weekly", priority: 0.8 })),
  ];
}
