import { URL_SITE } from "@/lib/site";

export default function robots() {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/atelier", "/studio", "/api/", "/compte", "/connexion", "/panier", "/recherche", "/essayage"],
    },
    sitemap: `${URL_SITE}/sitemap.xml`,
    host: URL_SITE,
  };
}
