import Link from "next/link";
import CarteProduit from "../components/CarteProduit";
import Tri from "./Tri";
import { couleursDispo, filtrer, memeModele, familles, typesDe, categorie } from "@/lib/produits";
import { lienCategorie, texteCategorie, absolue, jsonLd } from "@/lib/site";

// Adresse d'une vue de la boutique : la catégorie dans le chemin, couleur et tri en paramètres.
export const lienBoutique = ({ famille, type, couleur, tri } = {}) => {
  const base = lienCategorie(type || (famille && famille !== "tout" ? famille : ""));
  const q = new URLSearchParams();
  if (couleur) q.set("couleur", couleur);
  if (tri && tri !== "vedette") q.set("tri", tri);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
};

// Liste des pièces de la boutique, pour une famille (Pantalons) ou un type (Bloomers).
export default function Liste({ produits, categories, famille = "tout", type = "", couleur = "", tri = "vedette" }) {
  const fam = categorie(categories, famille);
  const typ = categorie(categories, type);
  const types = fam ? typesDe(categories, fam.id) : [];
  const liste = filtrer(produits, { famille, type, couleur, tri });
  const compte = (filtre) => filtrer(produits, filtre).length;
  const etat = { famille, type, couleur, tri };
  const lien = (changement) => lienBoutique({ ...etat, ...changement });

  const fil = [{ nom: "Boutique", chemin: "/boutique" }];
  if (fam) fil.push({ nom: fam.nom, chemin: lienCategorie(fam.id) });
  if (typ && typ.id !== fam?.id) fil.push({ nom: typ.nom, chemin: lienCategorie(typ.id) });

  return (
    <main className="page">
      {fil.length > 1 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: fil.map((f, i) => ({ "@type": "ListItem", position: i + 1, name: f.nom, item: absolue(f.chemin) })),
        })} />
      )}
      <header className="boutique-entete entree">
        <p className="surtitre">{fam ? `La boutique · ${fam.nom}` : "La boutique"}</p>
        <h1>{typ ? typ.nom : fam ? fam.nom : "Toute la collection"}</h1>
        <p className="sous-titre">
          {texteCategorie(typ) || texteCategorie(fam) || "Chaque pièce est cousue à la main, à la commande, dans des velours et cotons choisis pour leur douceur."}
        </p>
      </header>

      <nav className="filtres" aria-label="Familles">
        <Link href={lien({ famille: "", type: "" })} className={!fam ? "actif" : ""}>Tout voir</Link>
        {familles(categories).map((f) => (
          <Link key={f.id} href={lien({ famille: f.id, type: "" })} className={fam?.id === f.id ? "actif" : ""}>
            {f.nom} <span className="compte">{compte({ famille: f.id })}</span>
          </Link>
        ))}
      </nav>

      {types.length > 0 && (
        <nav className="sous-filtres" aria-label={`Types de ${fam.nom.toLowerCase()}`}>
          <Link href={lien({ type: "" })} className={!typ ? "actif" : ""}>Tous les {fam.nom.toLowerCase()}</Link>
          {types.map((t) => (
            <Link key={t.id} href={lien({ type: t.id })} className={typ?.id === t.id ? "actif" : ""}>
              {t.nom} <span className="compte">{compte({ famille: fam.id, type: t.id })}</span>
            </Link>
          ))}
        </nav>
      )}

      <div className="barre-outils">
        <div className="filtre-couleurs">
          <span className="note">Couleur</span>
          {couleursDispo(produits).map((c) => (
            <Link key={c.id} href={lien({ couleur: couleur === c.id ? "" : c.id })} rel="nofollow"
              className={`pastille ${couleur === c.id ? "actif" : ""}`} title={c.label} aria-label={c.label}
              style={{ background: c.hex }} />
          ))}
          {couleur && <Link href={lien({ couleur: "" })} className="note lien-souligne">Effacer</Link>}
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
