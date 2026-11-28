import Link from "next/link";
import { notFound } from "next/navigation";
import { PRODUITS, produit, prix, memeModele, pourCompleter, GUIDE_TAILLES, CATEGORIES } from "@/lib/produits";
import Galerie from "./Galerie";
import AjoutPanier from "../../components/AjoutPanier";
import CarteProduit from "../../components/CarteProduit";

export function generateStaticParams() {
  return PRODUITS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const p = produit((await params).slug);
  return p ? { title: p.nomComplet, description: p.accroche } : { title: "Produit" };
}

export default async function FicheProduit({ params }) {
  const p = produit((await params).slug);
  if (!p) notFound();
  const variantes = memeModele(p);
  const cat = CATEGORIES.find((c) => c.id === p.categorie);

  return (
    <main className="page">
      <nav className="fil">
        <Link href="/boutique">Boutique</Link> / <Link href={`/boutique?categorie=${p.categorie}`}>{cat.label}</Link> / <span>{p.nomComplet}</span>
      </nav>

      <div className="fiche">
        <Galerie images={p.images} nom={p.nomComplet} />

        <div className="fiche-texte">
          {p.nouveau && <span className="badge badge-inline">Nouveau</span>}
          <h1>{p.nom}</h1>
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

          <AjoutPanier slug={p.slug} tailles={p.tailles} />

          <p className="fiche-delai">✂︎ Cousu à la main à la commande : expédition sous 2 à 3 semaines.</p>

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
              <p>Chaque pièce est coupée et cousue à la main une fois ta commande passée. Comptez 2 à 3 semaines de fabrication, puis 2 à 4 jours de livraison en France.</p>
            </details>
          </div>
        </div>
      </div>

      <section className="completer">
        <div className="completer-entete">
          <h2>Pour compléter la tenue</h2>
          <Link href="/essayage" className="lien-souligne">Composer sur le mannequin →</Link>
        </div>
        <div className="grille">
          {pourCompleter(p, 4).map((x) => <CarteProduit key={x.slug} p={x} />)}
        </div>
      </section>
    </main>
  );
}
