import Studio from "./Studio";
import { chargerCatalogue } from "@/lib/catalogue";

export const metadata = { title: "Studio photo", robots: { index: false } };
export const revalidate = 60;

export default async function PageStudio() {
  const { produits, categories } = await chargerCatalogue();
  return <Studio produits={produits} categories={categories} />;
}
