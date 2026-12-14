import Link from "next/link";
import CarteProduit from "./components/CarteProduit";
import NewsletterForm from "./components/NewsletterForm";
import { memeModele } from "@/lib/produits";
import { chargerProduits, chargerLooks } from "@/lib/catalogue";
import PhotoLook from "./components/PhotoLook";
import { SITE } from "@/lib/site";

export const revalidate = 60;

export const metadata = { alternates: { canonical: "/" } };

// Fiche d'identité de la marque lue par Google (nom, logo, site)
const MARQUE = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE}/#marque`,
      name: "Aubatifé",
      url: SITE,
      logo: `${SITE}/apple-icon`,
      description: "Atelier français de vêtements d'enfants en velours côtelé, cousus main à la commande, du 3 mois au 6 ans.",
    },
    { "@type": "WebSite", "@id": `${SITE}/#site`, name: "Aubatifé", url: SITE, inLanguage: "fr-FR", publisher: { "@id": `${SITE}/#marque` } },
  ],
};

const UNIVERS = [
  { titre: "Bloomers", lien: "/boutique?famille=pantalons&type=bloomers", image: "/produits/bloomer-moutarde-solo.jpg" },
  { titre: "Pantalons velours", lien: "/boutique?famille=pantalons&type=pantalons-velours", image: "/produits/pantalons-trio.jpg" },
  { titre: "Hauts & accessoires", lien: "/boutique?famille=hauts", image: "/ambiance/tenue-blouse-fuchsia.jpg" },
];

export default async function Home() {
  const [produits, looks] = await Promise.all([chargerProduits(), chargerLooks()]);
  const nouveautes = produits.filter((p) => p.nouveau).slice(0, 4);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(MARQUE).replace(/</g, "\\u003c") }} />
      <section className="accueil-hero">
        <div className="accueil-hero-texte">
          <p className="surtitre">Collection hiver · velours côtelé</p>
          <h1>Des petits habits tout doux, cousus main.</h1>
          <p>Bloomers et pantalons baggy en velours côtelé, blouses à collerette, du 3 mois au 6 ans. Dès 33 €, livraison offerte.</p>
          <div className="actions">
            <Link href="/boutique" className="bouton bouton-plein">Découvrir la collection</Link>
            <Link href="/looks" className="bouton bouton-clair">Composer un look</Link>
          </div>
        </div>
        <div className="accueil-hero-images">
          <img className="hero-img-unique" src="/ambiance/accueil-tenues.jpg" alt="Trois tenues Aubatifé accrochées au mur, avec une guirlande lumineuse" />
        </div>
      </section>

      <section className="bandeau-valeurs">
        <span>Cousu main</span>
        <span>Frais de port inclus</span>
        <span>Fabriqué à la commande</span>
        <span>Velours 100 % coton</span>
        <span>Revers qui grandissent avec l&apos;enfant</span>
      </section>

      <section className="section">
        <div className="section-entete anim">
          <h2>Nouveautés de l&apos;atelier</h2>
          <Link href="/boutique?tri=nouveautes" className="lien-souligne">Voir les nouveautés →</Link>
        </div>
        <div className="grille">
          {nouveautes.map((p) => <CarteProduit key={p.slug} p={p} couleurs={memeModele(produits, p)} />)}
        </div>
      </section>

      <section className="section">
        <div className="section-entete anim">
          <h2>Les univers</h2>
          <Link href="/boutique" className="lien-souligne">Tout voir →</Link>
        </div>
        <div className="univers">
          {UNIVERS.map((u) => (
            <Link key={u.titre} href={u.lien} className="univers-carte anim">
              <span className="univers-photo"><img src={u.image} alt="" loading="lazy" /></span>
              <span className="univers-titre">{u.titre} <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </div>
      </section>

      {looks[0] && (
        <section className="section">
          <div className="section-entete anim">
            <h2>Shop the look</h2>
            <Link href="/lookbook" className="lien-souligne">Tout le lookbook →</Link>
          </div>
          <p className="offre-ouverture anim">
            À l&apos;occasion de l&apos;ouverture de la boutique Aubatifé, pour 2 produits achetés,
            un foulard t&apos;est offert, jusqu&apos;à fin décembre.
          </p>
          <div className="accueil-look anim">
            <PhotoLook look={looks[0]} produits={produits} />
          </div>
        </section>
      )}

      <section className="histoire anim">
        <img src="/ambiance/bloomers-collection.jpg" alt="Les bloomers en velours de l'atelier" loading="lazy" />
        <div className="histoire-texte">
          <p className="surtitre">L&apos;atelier</p>
          <h2>Des couleurs d&apos;hiver, des matières qui durent</h2>
          <p>
            Olive, moutarde, brique, caramel… Je choisis des velours côtelés aux couleurs chaudes, faciles
            à mélanger entre eux. Chaque pièce est coupée et cousue à la main, en petite quantité, pour
            habiller les tout-petits sans rien gaspiller.
          </p>
          <Link href="/qui-suis-je" className="bouton bouton-clair">Découvrir l&apos;atelier</Link>
        </div>
      </section>

      <section className="essayage-teaser anim">
        <div>
          <p className="surtitre">Tu hésites ?</p>
          <h2>On compose le look avec toi</h2>
          <p>Habille notre petit mannequin, change les couleurs, ou laisse-nous proposer une association qui va bien ensemble.</p>
          <Link href="/looks" className="bouton bouton-plein">Composer un look</Link>
        </div>
      </section>

      <section className="newsletter anim">
        <h2>La lettre de l&apos;atelier</h2>
        <p>Les nouvelles couleurs, les ventes privées et les coulisses, une fois par mois.</p>
        <NewsletterForm />
      </section>
    </>
  );
}
