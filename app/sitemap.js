import { chargerCatalogue } from "@/lib/catalogue";
import { absolue, lienCategorie } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap() {
  const { produits, categories } = await chargerCatalogue();
  const maintenant = new Date();
  const page = (chemin, priority, changeFrequency = "weekly") => ({ url: absolue(chemin), lastModified: maintenant, changeFrequency, priority });

  return [
    page("/", 1, "daily"),
    page("/boutique", 0.9, "daily"),
    ...categories.map((c) => page(lienCategorie(c.id), c.parent ? 0.8 : 0.85)),
    ...produits.map((p) => ({ ...page(`/boutique/${p.slug}`, 0.7), images: p.images.slice(0, 3).map((i) => absolue(i)) })),
    page("/lookbook", 0.6),
    page("/looks", 0.5),
    page("/qui-suis-je", 0.5, "monthly"),
    page("/contact", 0.4, "monthly"),
    page("/livraison-retours", 0.4, "monthly"),
    page("/cgv", 0.2, "yearly"),
    page("/mentions-legales", 0.1, "yearly"),
    page("/confidentialite", 0.1, "yearly"),
  ];
}
