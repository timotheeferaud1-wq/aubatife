import { meta } from "@/lib/site";
import Link from "next/link";
import PhotoLook from "../components/PhotoLook";
import { chargerCatalogue, chargerLooks } from "@/lib/catalogue";

export const metadata = meta({ titre: "Lookbook · tenues enfant en velours", description: "Les pièces Aubatifé portées : touchez un vêtement sur la photo pour le découvrir et le commander.", chemin: "/lookbook" });
export const revalidate = 60;

export default async function Lookbook() {
  const [{ produits }, looks] = await Promise.all([chargerCatalogue(), chargerLooks()]);

  return (
    <main className="page">
      <header className="boutique-entete entree">
        <p className="surtitre">Lookbook</p>
        <h1>Nos pièces, portées</h1>
        <p className="sous-titre">Touchez un vêtement sur la photo pour le découvrir et le commander.</p>
      </header>
      <div className="lookbook-grille">
        {looks.map((l) => <PhotoLook key={l.id} look={l} produits={produits} />)}
      </div>
      <section className="centre bloc-cta anim" style={{ marginTop: "4rem" }}>
        <h2>Envie d&apos;un autre mélange ?</h2>
        <p>Composez votre propre look sur notre petit mannequin.</p>
        <Link href="/looks" className="bouton bouton-plein">✨ Composer un look</Link>
      </section>
    </main>
  );
}
