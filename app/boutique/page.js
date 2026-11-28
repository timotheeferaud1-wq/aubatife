import Link from "next/link";
import CarteProduit from "../components/CarteProduit";
import Tri from "./Tri";
import { couleursDispo, filtrer, memeModele, familles, typesDe, categorie } from "@/lib/produits";
import { chargerCatalogue } from "@/lib/catalogue";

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
  const { famille = "tout", type = "", couleur = "", tri = "vedette" } = params;
  const { produits, categories } = await chargerCatalogue();

  const fam = categorie(categories, famille);
  const typ = categorie(categories, type);
  const types = fam ? typesDe(categories, fam.id) : [];
  const liste = filtrer(produits, { famille, type, couleur, tri });
  const compte = (filtre) => filtrer(produits, filtre).length;

  return (
    <main className="page">
      <header className="boutique-entete entree">
        <p className="surtitre">{fam ? `La boutique · ${fam.nom}` : "La boutique"}</p>
        <h1>{typ ? typ.nom : fam ? fam.nom : "Toute la collection"}</h1>
        <p className="sous-titre">
          {typ?.description || fam?.description || "Chaque pièce est cousue à la main, à la commande, dans des velours et cotons choisis pour leur douceur."}
        </p>
      </header>

      <nav className="filtres" aria-label="Familles">
        <Link href={lienAvec(params, { famille: "", type: "" })} className={!fam ? "actif" : ""}>Tout voir</Link>
        {familles(categories).map((f) => (
          <Link key={f.id} href={lienAvec(params, { famille: f.id, type: "" })} className={fam?.id === f.id ? "actif" : ""}>
            {f.nom} <span className="compte">{compte({ famille: f.id })}</span>
          </Link>
        ))}
      </nav>

      {types.length > 0 && (
        <nav className="sous-filtres" aria-label={`Types de ${fam.nom.toLowerCase()}`}>
          <Link href={lienAvec(params, { type: "" })} className={!typ ? "actif" : ""}>Tous les {fam.nom.toLowerCase()}</Link>
          {types.map((t) => (
            <Link key={t.id} href={lienAvec(params, { type: t.id })} className={typ?.id === t.id ? "actif" : ""}>
              {t.nom} <span className="compte">{compte({ famille: fam.id, type: t.id })}</span>
            </Link>
          ))}
        </nav>
      )}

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
