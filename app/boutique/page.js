import Link from "next/link";
import CarteModele from "./CarteModele";
import FiltresMobile from "./FiltresMobile";
import Tri from "./Tri";
import { couleursDispo, filtrer, memeModele, familles, typesDe, categorie } from "@/lib/produits";
import { chargerCatalogue } from "@/lib/catalogue";

export const revalidate = 60;

const FIN = "cousus main à la commande en France, du 3 mois au 6 ans. Livraison 3,99 €.";

// Titre, description et adresse de référence propres à chaque catégorie.
// Les filtres couleur et tri restent utilisables mais ne sont pas indexés par Google.
export async function generateMetadata({ searchParams }) {
  const { famille = "tout", type = "", couleur = "", tri = "vedette" } = await searchParams;
  const { categories } = await chargerCatalogue();
  const fam = categorie(categories, famille);
  const typ = fam ? categorie(categories, type) : null;
  const cat = typ || fam;

  const q = new URLSearchParams();
  if (fam) q.set("famille", fam.id);
  if (typ) q.set("type", typ.id);
  const canonical = q.size ? `/boutique?${q}` : "/boutique";

  const title = cat ? `${cat.nom} pour bébé et enfant, cousus main` : "Vêtements bébé et enfant en velours côtelé, cousus main";
  const intro = cat?.description?.trim();
  const description = cat
    ? `${intro ? `${intro} ` : `${cat.nom} en velours et cotons choisis, `}${intro ? FIN.charAt(0).toUpperCase() + FIN.slice(1) : FIN}`
    : `Bloomers, pantalons en velours côtelé, blouses et accessoires pour enfants, ${FIN}`;

  // Filtre couleur, tri, ou paramètre inconnu : page utile aux visiteurs mais pas à Google.
  const filtree = Boolean(couleur) || (tri && tri !== "vedette") || (famille !== "tout" && !fam) || (type && !typ);

  return {
    title,
    description,
    alternates: { canonical },
    ...(filtree && { robots: { index: false, follow: true } }),
  };
}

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

  // Une carte par modèle (les coloris en pastilles), dans l'ordre de la liste filtrée et triée.
  const vus = new Set();
  const modeles = liste.filter((p) => !vus.has(p.modele) && vus.add(p.modele)).map((p) => {
    const variantes = memeModele(produits, p).filter((v) => v.actif !== false);
    return { variantes, depart: Math.max(0, variantes.findIndex((v) => v.slug === p.slug)) };
  });
  const couleurs = couleursDispo(produits);
  const texteCompte = `${modeles.length} modèle${modeles.length > 1 ? "s" : ""} · ${liste.length} coloris`;
  const liensMobile = {
    couleur: Object.fromEntries(couleurs.map((c) => [c.id, lienAvec(params, { couleur: couleur === c.id ? "" : c.id })])),
    tri: Object.fromEntries(["vedette", "nouveautes", "prix-asc", "prix-desc"].map((t) => [t, lienAvec(params, { tri: t })])),
    effacer: lienAvec(params, { couleur: "", tri: "" }),
  };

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
          {couleurs.map((c) => (
            <Link key={c.id} href={lienAvec(params, { couleur: couleur === c.id ? "" : c.id })}
              className={`pastille ${couleur === c.id ? "actif" : ""}`} title={c.label} aria-label={c.label}
              style={{ background: c.hex }} />
          ))}
          {couleur && <Link href={lienAvec(params, { couleur: "" })} className="note lien-souligne">Effacer</Link>}
        </div>
        <div className="barre-droite">
          <span className="note">{texteCompte}</span>
          <Tri valeur={tri} />
        </div>
      </div>

      <FiltresMobile couleurs={couleurs} couleur={couleur} tri={tri} liens={liensMobile} compte={texteCompte} />

      {liste.length === 0 ? (
        <div className="vide">
          <p>Aucune pièce ne correspond pour l&apos;instant.</p>
          <Link href="/boutique" className="bouton bouton-clair">Tout voir</Link>
        </div>
      ) : (
        <div className="grille grille-boutique">
          {modeles.map((m, k) => <CarteModele key={m.variantes[0].modele} variantes={m.variantes} depart={m.depart} prioritaire={k < 4} />)}
        </div>
      )}
    </main>
  );
}
