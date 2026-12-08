import { chargerCatalogue } from "@/lib/catalogue";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap() {
  const pages = ["", "/boutique", "/lookbook", "/looks", "/qui-suis-je", "/contact", "/cgv", "/mentions-legales"];
  const { produits } = await chargerCatalogue();
  return [
    ...pages.map((p) => ({ url: `${SITE}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : 0.6 })),
    ...produits.map((p) => ({ url: `${SITE}/boutique/${p.slug}`, changeFrequency: "weekly", priority: 0.8 })),
  ];
}
