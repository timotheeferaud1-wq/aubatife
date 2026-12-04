import { revalidatePath } from "next/cache";
import { cleSecrete } from "./supabase-admin";

// Vérifie le code du tableau de bord (variable ADMIN_CODE dans Vercel), envoyé dans l'en-tête x-code.
export function refusAdmin(req) {
  const code = process.env.ADMIN_CODE;
  if (!code) return "Ajoute la variable ADMIN_CODE dans Vercel pour activer le tableau de bord.";
  if (!cleSecrete()) return "Ajoute la variable BOUTIQUE_SUPABASE_SECRET dans Vercel (clé secrète du projet Supabase de la boutique).";
  if (req.headers.get("x-code") !== code) return "Code incorrect.";
  return null;
}

// Le site se met à jour tout de suite après une modification.
export const rafraichirSite = () => revalidatePath("/", "layout");

// Champs modifiables d'un produit, et leur nettoyage.
const texte = (v, max = 2000) => String(v ?? "").trim().slice(0, max);
export const CHAMPS_PRODUIT = {
  nom: (v) => texte(v, 120),
  couleur_label: (v) => texte(v, 80),
  couleur_hex: (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : null),
  prix: (v) => { const n = Math.round(Number(v) * 100) / 100; return Number.isFinite(n) && n >= 0 ? n : undefined; },
  accroche: (v) => texte(v, 300),
  description: (v) => texte(v, 3000),
  matiere: (v) => texte(v, 500),
  categorie_id: (v) => texte(v, 60),
  tailles: (v) => (Array.isArray(v) ? v.map((t) => texte(t, 30)).filter(Boolean).slice(0, 20) : undefined),
  stock: (v) => {
    if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
    const r = {};
    for (const [t, n] of Object.entries(v)) {
      const q = parseInt(n, 10);
      if (texte(t, 30) && Number.isFinite(q) && q >= 0) r[texte(t, 30)] = q;
    }
    return r;
  },
  sur_commande: (v) => !!v,
  nouveau: (v) => !!v,
  actif: (v) => !!v,
  ordre: (v) => (Number.isFinite(parseInt(v, 10)) ? parseInt(v, 10) : undefined),
};

export function nettoyer(champs, regles) {
  const r = {};
  for (const [cle, valeur] of Object.entries(champs || {})) {
    if (!regles[cle]) continue;
    const propre = regles[cle](valeur);
    if (propre !== undefined) r[cle] = propre;
  }
  return r;
}

// Champs communs à tous les coloris d'un même modèle (renommer le modèle, changer son prix…)
export const CHAMPS_MODELE = ["nom", "prix", "accroche", "description", "matiere", "categorie_id", "tailles", "sur_commande"];
