import { nomAvecCouleur } from "./produits";
import { supabase } from "./supabase";
import { photoDetouree } from "./detoures";
import { PRODUITS, CATEGORIES_SECOURS, LOOKS_SECOURS, PROFILS_SECOURS } from "./produits";

const SECOURS = { produits: PRODUITS.map((p) => ({ ...p, detoure: photoDetouree(p.slug) })), categories: CATEGORIES_SECOURS };

// Photos retirées du site à la demande de l'atelier : jamais affichées, même si elles restent en base.
export const PHOTOS_RETIREES = ["/looks/look-chemise-ourle-olive.jpg"];

// APERÇU SEULEMENT : bloomers imprimés ou à carreaux masqués. En ligne, le retrait se fait depuis la base (colonne « actif »).
const MASQUES_APERCU = process.env.VERCEL_ENV === "preview"
  ? ["bouffant-vichy-rouille", "bouffant-vichy-bordeaux", "bouffant-vichy-vert", "bouffant-fleuri", "bouffant-pied-de-poule", "bouffant-vichy-noir", "bouffant-tartan", "bouffant-tattersall"]
  : [];

// Ordre d'affichage des photos : produit, porté, détail, ambiance
export const ROLES = ["packshot", "porte", "detail", "ambiance"];
function imagesDe(r) {
  const liste = [...(r.produit_images || [])].filter((x) => !PHOTOS_RETIREES.includes(x.url)).sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.ordre - b.ordre);
  const images = liste.length ? liste.map((x) => x.url) : r.images?.filter((u) => !PHOTOS_RETIREES.includes(u)).length ? r.images.filter((u) => !PHOTOS_RETIREES.includes(u)) : ["/produits/bloomer-taupe-solo.jpg"];
  return { images, photos: liste.map((x) => ({ id: x.id, role: x.role, url: x.url })) };
}

// Lit les catégories et les produits dans Supabase (copie de secours si la base ne répond pas).
export async function chargerCatalogue() {
  try {
    const [cats, prods] = await Promise.all([
      supabase.from("categories").select("*").order("ordre"),
      supabase.from("produits").select("*, produit_images(id, role, url, ordre)").order("ordre"),
    ]);
    if (cats.error || prods.error || !prods.data?.length) throw cats.error || prods.error || new Error("Catalogue vide");

    const categories = cats.data.map((c) => ({ id: c.id, nom: c.nom, parent: c.parent_id, description: c.description, ordre: c.ordre }));
    const parentDe = (id) => categories.find((c) => c.id === id)?.parent || id;

    const produits = prods.data.filter((r) => !MASQUES_APERCU.includes(r.slug)).map((r) => ({
      slug: r.slug,
      modele: r.modele,
      nom: r.nom,
      categorie: r.categorie_id,
      famille: parentDe(r.categorie_id),
      couleur: r.couleur,
      couleurLabel: r.couleur_label,
      couleurHex: r.couleur_hex,
      nomComplet: nomAvecCouleur(r.nom, r.couleur_label),
      prix: Number(r.prix),
      majLe: r.updated_at || null,
      accroche: r.accroche || "",
      description: r.description || "",
      matiere: r.matiere || "",
      tailles: r.tailles?.length ? r.tailles : ["Taille unique"],
      ...imagesDe(r),
      detoure: photoDetouree(r.slug), // photo sur fond transparent, ou null si la pièce n'en a pas encore
      stock: r.stock || {},
      surCommande: r.sur_commande !== false,
      nouveau: r.nouveau,
      ordre: r.ordre,
    }));
    // Si presque tout est « Nouveau », l'étiquette ne dit plus rien : on ne l'affiche que si elle distingue vraiment.
    const badges = produits.filter((p) => p.nouveau).length <= produits.length / 3;
    produits.forEach((p) => { p.badge = badges && !!p.nouveau; });
    // Une sous-rubrique sans aucune pièce visible n'apparaît pas dans le menu
    const remplies = new Set(produits.map((p) => p.categorie));
    return { produits, categories: categories.filter((c) => !c.parent || remplies.has(c.id)) };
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

// Profils photo : un enfant, une photo de base, et une photo par vêtement porté (haut ou bas).
export async function chargerProfils() {
  try {
    const { data, error } = await supabase
      .from("profils")
      .select("id, nom, genre, age, image_base, ceinture, ordre, profil_poses(produit_slug, zone, image)")
      .order("ordre");
    if (error) throw error;
    return data.filter((p) => !PHOTOS_RETIREES.includes(p.image_base)).map((p) => ({
      id: p.id, nom: p.nom, genre: p.genre, age: p.age || "", image: p.image_base, ceinture: Number(p.ceinture),
      poses: (p.profil_poses || []).map((x) => ({ slug: x.produit_slug, zone: x.zone, image: x.image })),
    }));
  } catch (e) {
    console.error("Profils Supabase indisponibles, copie de secours utilisée :", e?.message);
    return PROFILS_SECOURS;
  }
}
