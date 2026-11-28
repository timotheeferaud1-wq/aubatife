import RechercheClient from "./RechercheClient";
import { chargerProduits } from "@/lib/catalogue";

export const metadata = { title: "Rechercher" };
export const revalidate = 60;

export default async function Recherche() {
  return <RechercheClient produits={await chargerProduits()} />;
}
