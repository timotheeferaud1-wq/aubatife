import { supabase } from "./supabase";
import { PRODUITS, CATEGORIES_SECOURS, LOOKS_SECOURS } from "./produits";

const SECOURS = { produits: PRODUITS, categories: CATEGORIES_SECOURS };

// Lit les catégories et les produits dans Supabase (copie de secours si la base ne répond pas).
export async function chargerCatalogue() {
  try {
    const [cats, prods] = await Promise.all([
      supabase.from("categories").select("*").order("ordre"),
      supabase.from("produits").select("*").order("ordre"),
    ]);
    if (cats.error || prods.error || !prods.data?.length) throw cats.error || prods.error || new Error("Catalogue vide");

    const categories = cats.data.map((c) => ({ id: c.id, nom: c.nom, parent: c.parent_id, description: c.description, ordre: c.ordre }));
    const parentDe = (id) => categories.find((c) => c.id === id)?.parent || id;

    const produits = prods.data.map((r) => ({
      slug: r.slug,
      modele: r.modele,
      nom: r.nom,
      categorie: r.categorie_id,
      famille: parentDe(r.categorie_id),
      couleur: r.couleur,
      couleurLabel: r.couleur_label,
      couleurHex: r.couleur_hex,
      nomComplet: `${r.nom} ${r.couleur_label.toLowerCase()}`,
      prix: Number(r.prix),
      accroche: r.accroche || "",
      description: r.description || "",
      matiere: r.matiere || "",
      tailles: r.tailles?.length ? r.tailles : ["Taille unique"],
      images: r.images?.length ? r.images : ["/produits/bloomer-taupe-solo.jpg"],
      nouveau: r.nouveau,
      ordre: r.ordre,
    }));
    return { produits, categories };
  } catch (e) {
    console.error("Catalogue Supabase indisponible, copie de secours utilisée :", e?.message);
    return SECOURS;
  }
}

export async function chargerProduits() {
  return (await chargerCatalogue()).produits;
}

// Lookbook : photos avec des points cliquables reliés aux produits.
export async function chargerLooks() {
  try {
    const { data, error } = await supabase
      .from("looks")
      .select("id, titre, image, description, ordre, look_points(produit_slug, x, y)")
      .order("ordre");
    if (error) throw error;
    return data.map((l) => ({
      id: l.id, titre: l.titre, image: l.image, description: l.description || "",
      points: (l.look_points || []).map((pt) => ({ slug: pt.produit_slug, x: Number(pt.x), y: Number(pt.y) })),
    }));
  } catch (e) {
    console.error("Lookbook Supabase indisponible, copie de secours utilisée :", e?.message);
    return LOOKS_SECOURS;
  }
}
