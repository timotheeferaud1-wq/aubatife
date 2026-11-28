import Link from "next/link";
import CarteProduit from "./components/CarteProduit";
import { PRODUITS } from "@/lib/produits";
import NewsletterForm from "./components/NewsletterForm";

export default function Home() {
  return (
    <>
      <section className="hero">
        <div>
          <p className="surtitre">Fait main, fait avec soin</p>
          <h1>Nouvelle collection bientôt disponible</h1>
          <Link href="/boutique" className="bouton">Découvrir</Link>
        </div>
      </section>

      <section className="intro">
        <p>
          Aubatifé imagine et fabrique des pièces en petites séries, dans un
          atelier à taille humaine. Des matières choisies, des finitions soignées,
          et des créations pensées pour durer.
        </p>
      </section>

      <section className="collection">
        <h2>La collection</h2>
        <div className="grille">
          {PRODUITS.slice(0, 4).map((p) => <CarteProduit key={p.slug} p={p} />)}
        </div>
        <p className="centre"><Link href="/boutique" className="lien-souligne">Voir toute la boutique →</Link></p>
      </section>

      <section className="concept">
        <div className="concept-image" />
        <div className="concept-texte">
          <p className="surtitre">Le concept</p>
          <h2>Créé à la commande</h2>
          <p>
            Chaque pièce est réalisée à la main, uniquement quand vous la
            commandez. Moins de stock, moins de gaspillage, et une gamme
            intemporelle aux couleurs douces.
          </p>
          <div className="actions">
            <Link href="/qui-suis-je" className="bouton">Qui suis-je</Link>
            <Link href="/essayage" className="bouton bouton-clair">Essayer une tenue</Link>
          </div>
        </div>
      </section>

      <section className="newsletter">
        <h2>Restons en contact</h2>
        <p>Soyez prévenu en premier des prochaines ventes et nouveautés.</p>
        <NewsletterForm />
      </section>
    </>
  );
}
