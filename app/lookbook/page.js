import Link from "next/link";
import PhotoLook from "../components/PhotoLook";
import { chargerCatalogue, chargerLooks } from "@/lib/catalogue";

export const metadata = {
  title: "Mes idées d'associations : tenues bébé et enfant en velours côtelé",
  description: "Nos looks pour bébé et enfant de 3 mois à 6 ans : bloomers, pantalons en velours côtelé et blouses à collerette, cousus main en France. Touche une photo pour voir chaque pièce.",
  alternates: { canonical: "/lookbook" },
};
export const revalidate = 60;

export default async function Lookbook() {
  const [{ produits }, looks] = await Promise.all([chargerCatalogue(), chargerLooks()]);

  return (
    <main className="page">
      <header className="boutique-entete entree">
        <p className="surtitre">Mes idées d&apos;associations</p>
        <h1>Nos pièces, portées</h1>
        <p className="sous-titre">Touchez un vêtement sur la photo pour le découvrir et le commander.</p>
      </header>
      <div className="lookbook-grille">
        {looks.map((l) => <PhotoLook key={l.id} look={l} produits={produits} />)}
      </div>
    </main>
  );
}
