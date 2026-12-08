import Link from "next/link";
import CarteProduit from "./components/CarteProduit";
import NewsletterForm from "./components/NewsletterForm";
import { memeModele } from "@/lib/produits";
import { chargerProduits, chargerLooks } from "@/lib/catalogue";
import PhotoLook from "./components/PhotoLook";
import { meta, jsonLd, absolue, URL_SITE, NOM_SITE, SLOGAN, DESCRIPTION_SITE, INSTAGRAM } from "@/lib/site";

export const revalidate = 60;

export const metadata = {
  ...meta({ chemin: "/", description: DESCRIPTION_SITE }),
  title: { absolute: `${NOM_SITE} · ${SLOGAN}` },
};

const UNIVERS = [
  { titre: "Bloomers", lien: "/boutique/bloomers", image: "/produits/bloomer-moutarde-solo.jpg", alt: "Bloomer en velours côtelé moutarde" },
  { titre: "Pantalons velours", lien: "/boutique/pantalons-velours", image: "/produits/pantalons-trio.jpg", alt: "Trois pantalons baggy en velours côtelé" },
  { titre: "Hauts & accessoires", lien: "/boutique/hauts", image: "/ambiance/tenue-blouse-fuchsia.jpg", alt: "Blouse à collerette et pantalon fuchsia" },
];

const ORGANISATION = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      "@id": `${URL_SITE}/#boutique`,
      name: NOM_SITE,
      alternateName: ["Aubatife", "Ohbatifé", "Ohbatife"],
      url: URL_SITE,
      logo: absolue("/icon.svg"),
      image: absolue("/ambiance/accueil-tenues.jpg"),
      description: DESCRIPTION_SITE,
      ...(INSTAGRAM && { sameAs: [INSTAGRAM] }),
    },
    { "@type": "WebSite", "@id": `${URL_SITE}/#site`, name: NOM_SITE, alternateName: "Aubatife", url: URL_SITE, inLanguage: "fr-FR", publisher: { "@id": `${URL_SITE}/#boutique` } },
  ],
};

export default async function Home() {
  const [produits, looks] = await Promise.all([chargerProduits(), chargerLooks()]);
  const nouveautes = produits.filter((p) => p.nouveau).slice(0, 4);
  // Seules les pièces de la photo « Shop the look » sont envoyées au navigateur (et pas tout le catalogue).
  const piecesDuLook = looks[0] ? produits.filter((p) => looks[0].points.some((pt) => pt.slug === p.slug)) : [];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(ORGANISATION)} />
      <section className="accueil-hero">
        <div className="accueil-hero-texte">
          <p className="surtitre">Collection hiver · velours côtelé</p>
          <h1>Des petits habits tout doux, cousus main.</h1>
          <p>Bloomers bouffants, pantalons à revers et blouses à collerette en velours côtelé, cousus main par Aubatifé pour les 3 mois – 6 ans.</p>
          <div className="actions">
            <Link href="/boutique" className="bouton bouton-plein">Découvrir la collection</Link>
            <Link href="/looks" className="bouton bouton-clair">Composer un look</Link>
          </div>
        </div>
        <div className="accueil-hero-images">
          <img className="hero-img-unique" src="/ambiance/accueil-tenues.jpg" alt="Trois tenues Aubatifé accrochées au mur, avec une guirlande lumineuse" width="1800" height="1350" fetchPriority="high" decoding="async" />
        </div>
      </section>

      <section className="bandeau-valeurs">
        <span>Cousu main</span>
        <span>Frais de port inclus</span>
        <span>Fabriqué à la commande en 2 à 3 semaines</span>
        <span>Velours 100 % coton</span>
        <span>Revers qui grandissent avec l&apos;enfant</span>
      </section>

      <section className="section">
        <div className="section-entete anim">
          <h2>Les univers</h2>
          <Link href="/boutique" className="lien-souligne">Tout voir →</Link>
        </div>
        <div className="univers">
          {UNIVERS.map((u) => (
            <Link key={u.titre} href={u.lien} className="univers-carte anim">
              <span className="univers-photo"><img src={u.image} alt={u.alt} loading="lazy" /></span>
              <span className="univers-titre">{u.titre} <span aria-hidden="true">→</span></span>
            </Link>
          ))}
        </div>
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

      {looks[0] && (
        <section className="section">
          <div className="section-entete anim">
            <h2>Shop the look</h2>
            <Link href="/lookbook" className="lien-souligne">Tout le lookbook →</Link>
          </div>
          <p className="offre-ouverture anim">
            À l&apos;occasion de l&apos;ouverture de la boutique Aubatifé, pour 2 produits achetés,
            un foulard vous est offert, jusqu&apos;à fin décembre.
          </p>
          <div className="accueil-look anim">
            <PhotoLook look={looks[0]} produits={piecesDuLook} />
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
          <p className="surtitre">Vous hésitez ?</p>
          <h2>On compose le look pour vous</h2>
          <p>Habillez notre petit mannequin, changez les couleurs, ou laissez-nous proposer une association qui va bien ensemble.</p>
          <Link href="/looks" className="bouton bouton-plein">✨ Composer un look</Link>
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
