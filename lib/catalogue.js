import { supabase } from "./supabase";
import { PRODUITS } from "./produits";

// Transforme une ligne de la table "produits" au format utilisé par le site.
const versProduit = (r) => ({
  slug: r.slug,
  modele: r.modele,
  nom: r.nom,
  categorie: r.categorie,
  couleur: r.couleur,
  couleurLabel: r.couleur_label,
  couleurHex: r.couleur_hex,
  nomComplet: `${r.nom} ${r.couleur_label.toLowerCase()}`,
  prix: Number(r.prix),
  accroche: r.accroche || "",
  description: r.description || "",
  matiere: r.matiere || "",
  tailles: r.tailles?.length ? r.tailles : ["Taille unique"],
  images: r.images?.length ? r.images : ["/produits/bloomer-taupe.jpg"],
  nouveau: r.nouveau,
  ordre: r.ordre,
});

// Lit le catalogue dans Supabase (catalogue de secours si la base ne répond pas).
export async function chargerProduits() {
  try {
    const { data, error } = await supabase.from("produits").select("*").order("ordre");
    if (error || !data?.length) throw error || new Error("Catalogue vide");
    return data.map(versProduit);
  } catch (e) {
    console.error("Catalogue Supabase indisponible, catalogue de secours utilisé :", e?.message);
    return PRODUITS;
  }
}
