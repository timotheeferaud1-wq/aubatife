import PanierClient from "./PanierClient";
import { chargerProduits } from "@/lib/catalogue";

export const metadata = { title: "Panier", robots: { index: false, follow: true } };
export const revalidate = 60;

export default async function Panier() {
  return <PanierClient produits={await chargerProduits()} />;
}
