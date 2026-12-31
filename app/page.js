import Link from "next/link";
import { offreNoelActive } from "@/lib/site";
import Image from "next/image";
import { prix } from "@/lib/produits";
import { chargerProduits, chargerLooks } from "@/lib/catalogue";
import { looksDetoures } from "@/lib/detoures";
import PhotoLook from "./components/PhotoLook";
import PrendreTout from "./components/PrendreTout";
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
      logo: `${SITE}/logo-aubatife.png`,
      description: "Atelier français de vêtements d'enfants en velours côtelé, cousus main à la commande, du 3 mois au 6 ans.",
    },
    { "@type": "WebSite", "@id": `${SITE}/#site`, name: "Aubatifé", url: SITE, inLanguage: "fr-FR", publisher: { "@id": `${SITE}/#marque` } },
  ],
};

// Une seule rubrique pour entrer dans la boutique : quatre rayons, avec leur pièce vedette et leur premier prix.
const RAYONS = [
  { titre: "Bloomers", lien: "/boutique?famille=pantalons&type=bloomers", vedette: "bouffant-olive", dedans: (p) => p.categorie === "bloomers" },
  { titre: "Pantalons", lien: "/boutique?famille=pantalons", vedette: "ourle-terracotta", dedans: (p) => p.famille === "pantalons" && p.categorie !== "bloomers" },
  { titre: "Hauts", lien: "/boutique?famille=hauts", vedette: "chemise-rayee-bleue", dedans: (p) => p.famille === "hauts" },
  { titre: "Accessoires", lien: "/boutique?famille=accessoires", vedette: "felin-sauge", dedans: (p) => p.famille === "accessoires" },
];

// La même tenue portée, en trois photos
const PORTE_PHOTOS = [
  ["/ambiance/petit-assis.jpg", "Un tout-petit assis par terre, en chemise rayée bleue et pantalon baggy taupe"],
  ["/ambiance/petit-debout.jpg", "La même tenue vue de dos, debout contre un mur"],
  ["/ambiance/petit-xylophone.jpg", "La même tenue vue du dessus, pendant qu'il joue du xylophone"],
];

const court = (n) => (Number.isInteger(n) ? `${n} €` : prix(n));

export default async function Home() {
  const [produits, looks] = await Promise.all([chargerProduits(), chargerLooks()]);
  const rayons = RAYONS.map((r) => {
    const pieces = produits.filter(r.dedans);
    const vedette = pieces.find((p) => p.slug === r.vedette) || pieces.find((p) => p.detoure) || pieces[0];
    const tarifs = pieces.map((p) => p.prix);
    const mini = Math.min(...tarifs);
    return { ...r, vedette, tarif: Math.max(...tarifs) === mini ? court(mini) : `Dès ${court(mini)}` };
  }).filter((r) => r.vedette);

  // Photo portée : les deux pièces que l'on voit sur l'enfant
  const porte = ["chemise-rayee-bleue", "ourle-taupe"].map((slug) => produits.find((p) => p.slug === slug)).filter(Boolean);

  const look = looks[0];
  const tenue = look ? look.points.map((pt) => produits.find((p) => p.slug === pt.slug)).filter(Boolean).sort((a, b) => b.prix - a.prix) : [];
  const total = tenue.reduce((s, p) => s + p.prix, 0);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(MARQUE).replace(/</g, "\u003c") }} />

      <section className="acc-ouverture">
        <div className="acc-ouverture-texte">
          <h1>Des petits habits tout doux, cousus main.</h1>
          <div className="actions">
            <Link href="/boutique" className="bouton bouton-plein">Découvrir la collection</Link>
            <Link href="/lookbook" className="bouton bouton-clair">Voir les tenues</Link>
          </div>
        </div>
        <Image className="acc-ouverture-photo" src="/detoures/accueil-tenues.jpg" alt="Trois tenues Aubatifé accrochées au mur, avec une guirlande lumineuse"
          width={1600} height={1200} sizes="(max-width: 900px) 100vw, 60vw" quality={85} priority />
      </section>

      <section className="section">
        <div className="section-entete">
          <h2>La collection</h2>
          <Link href="/boutique" className="lien-souligne">Tout voir</Link>
        </div>
        <div className="acc-rayons">
          {rayons.map((r) => (
            <Link key={r.titre} href={r.lien} className="acc-rayon">
              <span className={`carte-image ${r.vedette.detoure ? "detouree" : ""}`}>
                <Image src={r.vedette.detoure || r.vedette.images[0]} alt="" width={800} height={1000} sizes="(max-width: 900px) 50vw, 25vw" />
              </span>
              <strong>{r.titre}</strong>
              <span className="note">{r.tarif}</span>
            </Link>
          ))}
        </div>
      </section>

      {porte.length > 0 && (
        <section className="section acc-porte">
          <div className="section-entete"><h2>Faits pour jouer</h2></div>
          <div className="acc-porte-photos" tabIndex={0} role="group" aria-label="La tenue portée, en trois photos">
            {PORTE_PHOTOS.map(([src, alt]) => (
              <Image key={src} src={src} alt={alt} width={1080} height={1440} sizes="(max-width: 900px) 80vw, 33vw" />
            ))}
          </div>
          <div className="acc-porte-pieces">
            <ul>
              {porte.map((p) => (
                <li key={p.slug}>
                  <Link href={`/boutique/${p.slug}`}>
                    <Image src={p.detoure || p.images[0]} alt="" width={160} height={200} sizes="80px" />
                    <span><strong>{p.nomComplet}</strong>{prix(p.prix)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <PrendreTout pieces={porte} titre="Faits pour jouer" />
          </div>
        </section>
      )}

      {look && (
        <section className="section acc-tenue">
          <PhotoLook look={{ ...look, image: looksDetoures[look.image] || look.image }} produits={produits} compact />
          <div className="acc-tenue-texte">
            <h2>{look.titre}</h2>
            {look.description && <p>{look.description}</p>}
            {offreNoelActive() && <p className="offre-ouverture">Pour 2 pièces achetées, je t&apos;offre un foulard, jusqu&apos;au 31 décembre.</p>}
            <ul>
              {tenue.map((p) => (
                <li key={p.slug}>
                  <Link href={`/boutique/${p.slug}`}>
                    <Image src={p.detoure || p.images[0]} alt="" width={160} height={200} sizes="80px" />
                    <strong>{p.nomComplet}</strong>
                    <span>{prix(p.prix)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="acc-tenue-total">La tenue complète <strong>{prix(total)}</strong></p>
            <div className="actions">
              <PrendreTout pieces={tenue} titre={look.titre} />
              <Link href="/lookbook" className="bouton bouton-clair">Toutes mes idées d&apos;associations</Link>
            </div>
          </div>
        </section>
      )}

      <section className="section acc-atelier">
        <div>
          <h2>Augustin, Baptiste, Timothée et Félix</h2>
          <p>
            Aubatifé, ce sont les prénoms de mes quatre garçons. J&apos;ai commencé par les habiller eux, avec une machine
            à coudre et quelques coupons. Aujourd&apos;hui, je coupe et je couds chaque pièce à la main, à ta commande,
            dans mon atelier en France.
          </p>
          <Link href="/qui-suis-je" className="bouton bouton-clair">Découvrir l&apos;atelier</Link>
        </div>
        <Image className="acc-portraits" src="/detoures/portraits-garcons.webp" alt="Les portraits dessinés d'Augustin, Baptiste, Timothée et Félix, encadrés" width={1136} height={1476} sizes="(max-width: 900px) 100vw, 50vw" />
      </section>

      <section className="section acc-questions">
        <h2>Tes questions</h2>
        <div className="accordeons">
          <details open><summary>Quand vais-je recevoir ma commande&nbsp;?</summary><p>Compte 1 à 2 semaines de fabrication, puis 2 à 4 jours de livraison en France.</p></details>
          <details><summary>Comment choisir la bonne taille&nbsp;?</summary><p>Les tailles vont de 3 mois à 6 ans. Tu as les mesures exactes de ton enfant ? Choisis « Sur mesure » sur la fiche du produit.</p></details>
          <details><summary>Et si ça ne va pas&nbsp;?</summary><p>Retour ou échange sous 14 jours, selon les <Link href="/cgv" className="lien-souligne">conditions de vente</Link>.</p></details>
          <details><summary>Comment laver le velours côtelé&nbsp;?</summary><p>En machine à 30 °C, à l&apos;envers. Pas de sèche-linge, séchage à plat.</p></details>
        </div>
      </section>
    </>
  );
}
