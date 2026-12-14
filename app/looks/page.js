import LookClient from "./LookClient";
import { chargerCatalogue, chargerProfils } from "@/lib/catalogue";

export const metadata = {
  title: "Composer un look pour bébé ou enfant",
  description: "Assemble en quelques clics une tenue complète pour ton enfant : bas, haut et accessoire Aubatifé, cousus main en France, du 3 mois au 6 ans.",
  alternates: { canonical: "/looks" },
};
export const revalidate = 60;

export default async function Looks({ searchParams }) {
  const { avec } = await searchParams;
  const [{ produits }, profils] = await Promise.all([chargerCatalogue(), chargerProfils()]);
  const de = (f) => produits.filter((p) => p.famille === f);
  const impose = produits.find((p) => p.slug === avec);

  // Look de départ (le même côté serveur et navigateur) : la pièce demandée + des pièces qui vont avec
  const look = {
    bas: impose?.famille === "pantalons" ? impose : de("pantalons").find((p) => p.couleur === "taupe") || de("pantalons")[0] || null,
    haut: impose?.famille === "hauts" ? impose : de("hauts")[0] || null,
    accessoire: impose?.famille === "accessoires" ? impose : null,
  };
  return <LookClient produits={produits} lookInitial={look} profils={profils.filter((p) => p.poses.length)} />;
}
