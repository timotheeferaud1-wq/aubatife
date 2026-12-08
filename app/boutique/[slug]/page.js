import Link from "next/link";
import { notFound } from "next/navigation";
import { prix, memeModele, pourCompleter, GUIDE_TAILLES, categorie, familleDe } from "@/lib/produits";
import { chargerCatalogue, chargerLooks } from "@/lib/catalogue";
import { meta, absolue, jsonLd, lienCategorie, texteCategorie, NOM_SITE } from "@/lib/site";
import PhotoLook from "../../components/PhotoLook";
import Galerie from "./Galerie";
import AjoutPanier from "../../components/AjoutPanier";
import CarteProduit from "../../components/CarteProduit";
import Liste from "../Liste";

export const revalidate = 60;

// Une même adresse /boutique/… sert les catégories (/boutique/bloomers) et les produits (/boutique/bouffant-olive).
async function trouver(params) {
  const { produits, categories } = await chargerCatalogue();
  return { produits, categories, p: produits.find((x) => x.slug === params.slug), cat: categorie(categories, params.slug) };
}

export async function generateStaticParams() {
  const { produits, categories } = await chargerCatalogue();
  return [...categories.map((c) => ({ slug: c.id })), ...produits.map((p) => ({ slug: p.slug }))];
}

const enStock = (p) => Object.values(p.stock || {}).some((n) => n > 0);

export async function generateMetadata({ params }) {
  const { p, cat } = await trouver(await params);
  if (cat) {
    return meta({
      titre: `${cat.nom} enfant en velours côtelé, cousus main`,
      description: texteCategorie(cat) || `${cat.nom} pour enfants de 3 mois à 6 ans, cousus main à la commande par ${NOM_SITE}.`,
      chemin: lienCategorie(cat.id),
    });
  }
  if (!p) return { title: "Produit", robots: { index: false } };
  const tailles = p.tailles.length > 1 ? ` Du ${p.tailles[0]} au ${p.tailles[p.tailles.length - 1]}.` : "";
  return meta({
    titre: `${p.nomComplet} · ${prix(p.prix)}`,
    description: `${p.accroche}${tailles} Cousu main à la commande, frais de port inclus.`.slice(0, 300),
    chemin: `/boutique/${p.slug}`,
    image: p.images[0],
  });
}

function donneesProduit(p, fil) {
  const url = absolue(`/boutique/${p.slug}`);
  return [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: p.nomComplet,
      description: p.description || p.accroche,
      image: p.images.map((i) => absolue(i)),
      sku: p.slug,
      color: p.couleurLabel,
      material: p.matiere || undefined,
      brand: { "@type": "Brand", name: NOM_SITE },
      audience: { "@type": "PeopleAudience", suggestedMinAge: 0, suggestedMaxAge: 6 },
      url,
      offers: {
        "@type": "Offer",
        url,
        price: Number(p.prix).toFixed(2),
        priceCurrency: "EUR",
        itemCondition: "https://schema.org/NewCondition",
        availability: "https://schema.org/InStock",
        seller: { "@type": "Organization", name: NOM_SITE },
        shippingDetails: {
          "@type": "OfferShippingDetails",
          shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "EUR" },
          shippingDestination: { "@type": "DefinedRegion", addressCountry: "FR" },
          deliveryTime: {
            "@type": "ShippingDeliveryTime",
            handlingTime: { "@type": "QuantitativeValue", minValue: enStock(p) ? 1 : 14, maxValue: enStock(p) ? 2 : 21, unitCode: "DAY" },
            transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 4, unitCode: "DAY" },
          },
        },
        hasMerchantReturnPolicy: {
          "@type": "MerchantReturnPolicy",
          applicableCountry: "FR",
          returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
          merchantReturnDays: 14,
          returnMethod: "https://schema.org/ReturnByMail",
        },
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: fil.map((f, i) => ({ "@type": "ListItem", position: i + 1, name: f.nom, item: absolue(f.chemin) })),
    },
  ];
}

export default async function FicheProduit({ params, searchParams }) {
  const { slug } = await params;
  const { produits, categories, p, cat } = await trouver({ slug });
  if (cat) {
    const { couleur = "", tri = "vedette" } = (await searchParams) || {};
    const famille = cat.parent ? familleDe(categories, cat.id) : cat.id;
    return <Liste produits={produits} categories={categories} famille={famille} type={cat.parent ? cat.id : ""} couleur={couleur} tri={tri} />;
  }
  if (!p) notFound();
  const variantes = memeModele(produits, p);
  const vuDans = (await chargerLooks()).filter((l) => l.points.some((pt) => pt.slug === p.slug));
  const fam = categorie(categories, p.famille);
  const typ = categorie(categories, p.categorie);
  const fil = [{ nom: "Boutique", chemin: "/boutique" }];
  if (fam) fil.push({ nom: fam.nom, chemin: lienCategorie(fam.id) });
  if (typ && typ.id !== fam?.id) fil.push({ nom: typ.nom, chemin: lienCategorie(typ.id) });
  fil.push({ nom: p.nomComplet, chemin: `/boutique/${p.slug}` });

  return (
    <main className="page">
      {donneesProduit(p, fil).map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={jsonLd(d)} />)}
      <nav className="fil" aria-label="Fil d'Ariane">
        {fil.slice(0, -1).map((f, i) => <span key={f.chemin}>{i > 0 && " / "}<Link href={f.chemin}>{f.nom}</Link></span>)}
        {" / "}<span>{p.nomComplet}</span>
      </nav>

      <div className="fiche entree">
        <Galerie images={p.images} nom={p.nomComplet} />

        <div className="fiche-texte">
          {p.nouveau && <span className="badge badge-inline">Nouveau</span>}
          <h1>{p.nomComplet}</h1>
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

          <AjoutPanier slug={p.slug} tailles={p.tailles} stock={p.stock} surCommande={p.surCommande} />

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
              <details>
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
              <p>Chaque pièce est coupée et cousue à la main une fois ta commande passée. Comptez 2 à 3 semaines de fabrication, puis 2 à 4 jours de livraison en France. Les frais de port sont inclus dans le prix.</p>
            </details>
          </div>
        </div>
      </div>

      {vuDans.length > 0 && (
        <section className="completer anim">
          <div className="completer-entete">
            <h2>Vu dans le lookbook</h2>
            <Link href="/lookbook" className="lien-souligne">Tout le lookbook →</Link>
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
