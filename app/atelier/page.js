import Atelier from "./Atelier";
import { chargerCatalogue } from "@/lib/catalogue";

export const metadata = { title: "Atelier photos", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PageAtelier() {
  const { produits } = await chargerCatalogue();
  return <Atelier produits={produits} />;
}
