import Link from "next/link";
import CarteProduit from "../components/CarteProduit";
import Tri from "./Tri";
import { CATEGORIES, couleursDispo, filtrer, memeModele } from "@/lib/produits";
import { chargerProduits } from "@/lib/catalogue";

export const metadata = { title: "Boutique" };
export const revalidate = 60;

const lienAvec = (params, changement) => {
  const q = new URLSearchParams({ ...params, ...changement });
  [...q.entries()].forEach(([k, v]) => { if (!v || v === "tout" || v === "vedette") q.delete(k); });
  const s = q.toString();
  return s ? `/boutique?${s}` : "/boutique";
};

export default async function Boutique({ searchParams }) {
  const params = await searchParams;
  const { categorie = "tout", couleur = "", tri = "vedette" } = params;
  const produits = await chargerProduits();
  const liste = filtrer(produits, { categorie, couleur, tri });
  const cat = CATEGORIES.find((c) => c.id === categorie);

  return (
    <main className="page">
      <header className="boutique-entete entree">
        <p className="surtitre">La boutique</p>
        <h1>{categorie === "tout" ? "Toute la collection" : cat?.label}</h1>
        <p className="sous-titre">Chaque pièce est cousue à la main, à la commande, dans des velours et cotons choisis pour leur douceur.</p>
      </header>

      <nav className="filtres">
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={lienAvec(params, { categorie: c.id })} className={categorie === c.id ? "actif" : ""}>
            {c.label}
          </Link>
        ))}
      </nav>

      <div className="barre-outils">
        <div className="filtre-couleurs">
          <span className="note">Couleur</span>
          {couleursDispo(produits).map((c) => (
            <Link key={c.id} href={lienAvec(params, { couleur: couleur === c.id ? "" : c.id })}
              className={`pastille ${couleur === c.id ? "actif" : ""}`} title={c.label} aria-label={c.label}
              style={{ background: c.hex }} />
          ))}
          {couleur && <Link href={lienAvec(params, { couleur: "" })} className="note lien-souligne">Effacer</Link>}
        </div>
        <div className="barre-droite">
          <span className="note">{liste.length} pièce{liste.length > 1 ? "s" : ""}</span>
          <Tri valeur={tri} />
        </div>
      </div>

      {liste.length === 0 ? (
        <div className="vide">
          <p>Aucune pièce ne correspond pour l&apos;instant.</p>
          <Link href="/boutique" className="bouton bouton-clair">Tout voir</Link>
        </div>
      ) : (
        <div className="grille grille-boutique">
          {liste.map((p) => <CarteProduit key={p.slug} p={p} couleurs={memeModele(produits, p)} />)}
        </div>
      )}
    </main>
  );
}
