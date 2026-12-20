import Link from "next/link";
import { notFound } from "next/navigation";
import { prix, memeModele, pourCompleter, GUIDE_TAILLES, categorie } from "@/lib/produits";
import { chargerCatalogue, chargerLooks } from "@/lib/catalogue";
import PhotoLook from "../../components/PhotoLook";

export const revalidate = 60;

async function trouver(params) {
  const { produits, categories } = await chargerCatalogue();
  return { produits, categories, p: produits.find((x) => x.slug === params.slug) };
}
import Galerie from "./Galerie";
import { SITE } from "@/lib/site";
import BoutonFavori from "../../components/BoutonFavori";
import AjoutPanier from "../../components/AjoutPanier";
import CarteProduit from "../../components/CarteProduit";

export async function generateStaticParams() {
  return (await chargerCatalogue()).produits.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { p } = await trouver(await params);
  if (!p) return { title: "Produit" };
  const description = `${p.accroche} ${p.prix} €, cousu main à la commande, du 3 mois au 6 ans. Livraison 3,99 €.`;
  return {
    title: `${p.nomComplet}, pour bébé et enfant`,
    description,
    alternates: { canonical: `/boutique/${p.slug}` },
    openGraph: { type: "website", title: `${p.nomComplet} · Aubatifé`, description, url: `/boutique/${p.slug}`, images: p.images.slice(0, 1) },
  };
}

export default async function FicheProduit({ params }) {
  const { produits, categories, p } = await trouver(await params);
  if (!p) notFound();
  const variantes = memeModele(produits, p);
  const vuDans = (await chargerLooks()).filter((l) => l.points.some((pt) => pt.slug === p.slug));
  const fam = categorie(categories, p.famille);
  const typ = categorie(categories, p.categorie);
  // Données produit lues par Google (prix, disponibilité, photos) pour la recherche et Google Shopping
  const donnees = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.nomComplet,
    description: p.description || p.accroche,
    image: p.images.map((u) => `${SITE}${u}`),
    sku: p.slug,
    color: p.couleurLabel || undefined,
    brand: { "@type": "Brand", name: "Aubatifé" },
    offers: {
      "@type": "Offer",
      url: `${SITE}/boutique/${p.slug}`,
      priceCurrency: "EUR",
      price: p.prix.toFixed(2),
      availability: "https://schema.org/MadeToOrder",
      itemCondition: "https://schema.org/NewCondition",
      shippingDetails: { "@type": "OfferShippingDetails", shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "EUR" }, shippingDestination: { "@type": "DefinedRegion", addressCountry: "FR" } },
    },
  };
  const ariane = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Boutique", item: `${SITE}/boutique` },
      ...(fam ? [{ "@type": "ListItem", position: 2, name: fam.nom, item: `${SITE}/boutique?famille=${fam.id}` }] : []),
      ...(fam && typ ? [{ "@type": "ListItem", position: 3, name: typ.nom, item: `${SITE}/boutique?famille=${fam.id}&type=${typ.id}` }] : []),
      { "@type": "ListItem", position: fam ? (typ ? 4 : 3) : 2, name: p.nomComplet, item: `${SITE}/boutique/${p.slug}` },
    ],
  };

  return (
    <main className="page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ariane).replace(/</g, "\\u003c") }} />
      <nav className="fil">
        <Link href="/boutique">Boutique</Link>
        {fam && <> / <Link href={`/boutique?famille=${fam.id}`}>{fam.nom}</Link></>}
        {typ && typ.id !== fam?.id && <> / <Link href={`/boutique?famille=${fam?.id}&type=${typ.id}`}>{typ.nom}</Link></>}
        {" / "}<span>{p.nomComplet}</span>
      </nav>

      <div className="fiche entree">
        <Galerie images={p.images} nom={p.nomComplet} />

        <div className="fiche-texte">
          {p.nouveau && <span className="badge badge-inline">Nouveau</span>}
          <h1>{p.nomComplet.charAt(0).toUpperCase() + p.nomComplet.slice(1)}</h1>
          <p className="fiche-prix">{prix(p.prix)}</p>
          <p className="fiche-accroche">{p.accroche}</p>

          {variantes.length > 1 && (
            <div className="fiche-bloc">
              <p className="libelle">Couleur : <strong>{p.couleurLabel}</strong></p>
              <div className="pastilles-grandes">
                {variantes.map((v) => (
                  <Link key={v.slug} href={`/boutique/${v.slug}`} title={v.couleurLabel} aria-label={v.couleurLabel}
                    className={v.slug === p.slug ? "actif" : ""} style={{ background: v.couleurHex }} />
                ))}
              </div>
            </div>
          )}

          <AjoutPanier slug={p.slug} tailles={p.tailles} stock={p.stock} surCommande={p.surCommande} prix={p.prix}
            favori={<BoutonFavori slug={p.slug} nom={p.nomComplet} />} />
          <div className="fiche-favori-texte"><BoutonFavori slug={p.slug} nom={p.nomComplet} avecTexte /></div>
          <p className="note fiche-rassurance">Livraison 3,99 € · Retour ou échange sous 14 jours (voir les <Link href="/cgv" className="lien-souligne">conditions</Link>)</p>

          <Link href={`/looks?avec=${p.slug}`} className="fiche-look">✨ Avec quoi l&apos;associer ? <span>Voir des looks sur le mannequin →</span></Link>

          <p className="fiche-delai">{Object.values(p.stock || {}).some((n) => n > 0)
            ? "✂︎ Pièces en stock expédiées sous 48 h. Les autres tailles sont cousues à la commande (2 à 3 semaines)."
            : "✂︎ Cousu à la main à la commande : expédition sous 2 à 3 semaines."}</p>

          <div className="accordeons">
            <details open>
              <summary>Description</summary>
              <p>{p.description}</p>
            </details>
            <details>
              <summary>Matière et entretien</summary>
              <p>{p.matiere}</p>
              <p>Lavage en machine à 30 °C, à l&apos;envers. Pas de sèche-linge, séchage à plat.</p>
            </details>
            {p.tailles.length > 1 && (
              <details id="guide-tailles">
                <summary>Guide des tailles</summary>
                <table className="guide">
                  <thead><tr><th>Taille</th><th>Hauteur de l&apos;enfant</th></tr></thead>
                  <tbody>
                    {GUIDE_TAILLES.filter(([t]) => p.tailles.includes(t)).map(([t, h]) => (
                      <tr key={t}><td>{t}</td><td>{h}</td></tr>
                    ))}
                  </tbody>
                </table>
                <p className="note">Entre deux tailles ? Prends la plus grande, les revers et élastiques font le reste.</p>
              </details>
            )}
            <details>
              <summary>Fabrication et livraison</summary>
              <p>Chaque pièce est coupée et cousue à la main une fois ta commande passée. Compte 2 à 3 semaines de fabrication, puis 2 à 4 jours de livraison en France. La livraison coûte 3,99 € par commande, quel que soit le nombre de pièces.</p>
            </details>
          </div>
        </div>
      </div>

      {vuDans.length > 0 && (
        <section className="completer anim">
          <div className="completer-entete">
            <h2>Vu dans mes idées d&apos;associations</h2>
            <Link href="/lookbook" className="lien-souligne">Toutes les idées →</Link>
          </div>
          <div className="lookbook-grille">
            {vuDans.map((l) => <PhotoLook key={l.id} look={l} produits={produits} />)}
          </div>
        </section>
      )}

      <section className="completer anim">
        <div className="completer-entete">
          <h2>Pour compléter la tenue</h2>
          <Link href={`/looks?avec=${p.slug}`} className="lien-souligne">Voir sur le mannequin →</Link>
        </div>
        <div className="grille">
          {pourCompleter(produits, p).map((x) => <CarteProduit key={x.slug} p={x} couleurs={memeModele(produits, x)} />)}
        </div>
      </section>
    </main>
  );
}
