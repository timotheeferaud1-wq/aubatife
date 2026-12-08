import { SITE } from "@/lib/site";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/atelier", "/studio", "/compte", "/connexion", "/api/"] }],
    sitemap: `${SITE}/sitemap.xml`,
  };
}
