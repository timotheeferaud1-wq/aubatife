import Studio from "./Studio";
import { chargerCatalogue, chargerProfils } from "@/lib/catalogue";

export const metadata = { title: "Studio photo", robots: { index: false } };
export const revalidate = 60;

export default async function PageStudio() {
  const [{ produits, categories }, profils] = await Promise.all([chargerCatalogue(), chargerProfils()]);
  return <Studio produits={produits} categories={categories} profils={profils} />;
}
