import { chargerCatalogue } from "@/lib/catalogue";
import ListeFavoris from "./ListeFavoris";

export const metadata = { title: "Mes favoris", robots: { index: false } };

export default async function Favoris() {
  const { produits } = await chargerCatalogue();
  return <ListeFavoris produits={produits} />;
}
