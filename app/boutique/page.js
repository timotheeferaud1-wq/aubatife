import { permanentRedirect } from "next/navigation";
import Liste, { lienBoutique } from "./Liste";
import { chargerCatalogue } from "@/lib/catalogue";
import { meta } from "@/lib/site";

export const metadata = meta({
  titre: "Boutique · vêtements enfant en velours côtelé",
  description: "Toute la collection Aubatifé : bloomers, pantalons baggy, blouses à collerette, chemises, foulards et trousses, cousus main à la commande pour les 3 mois – 6 ans. Frais de port inclus.",
  chemin: "/boutique",
});
export const revalidate = 60;

export default async function Boutique({ searchParams }) {
  const { famille = "", type = "", couleur = "", tri = "vedette" } = await searchParams;

  // Anciennes adresses /boutique?famille=…&type=… : renvoi définitif vers /boutique/bloomers, etc.
  if (famille || type) permanentRedirect(lienBoutique({ famille, type, couleur, tri }));

  const { produits, categories } = await chargerCatalogue();
  return <Liste produits={produits} categories={categories} couleur={couleur} tri={tri} />;
}
