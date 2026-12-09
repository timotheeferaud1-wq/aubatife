// Favoris du visiteur. Gardés dans le navigateur (aucun compte nécessaire) et, si la cliente est connectée,
// recopiés sur son compte pour les retrouver sur tous ses appareils.
const CLE = "aubatife-favoris";
const CLE_INVITE = "aubatife-favoris-invite";
const SLUG = /^[a-z0-9-]{2,100}$/;

export function lireFavoris() {
  try {
    const l = JSON.parse(localStorage.getItem(CLE));
    return Array.isArray(l) ? l.filter((s) => SLUG.test(s)) : [];
  } catch {
    return [];
  }
}

function ecrire(liste) {
  try { localStorage.setItem(CLE, JSON.stringify([...new Set(liste)])); } catch {}
  if (typeof window !== "undefined") window.dispatchEvent(new Event("favoris-maj"));
}

export const estFavori = (slug) => lireFavoris().includes(slug);

// Ajoute ou retire un favori ; renvoie le nouvel état. Propose (une seule fois) de se connecter.
export function basculerFavori(slug) {
  const liste = lireFavoris();
  const actif = !liste.includes(slug);
  ecrire(actif ? [...liste, slug] : liste.filter((s) => s !== slug));
  fetch("/api/favoris", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug, actif }), keepalive: true })
    .then((r) => r.json())
    .then((r) => {
      if (actif && !r.connecte) {
        let deja = false;
        try { deja = !!localStorage.getItem(CLE_INVITE); localStorage.setItem(CLE_INVITE, "1"); } catch {}
        if (!deja) window.dispatchEvent(new Event("favoris-invite"));
      }
    })
    .catch(() => {});
  return actif;
}

// Au chargement : si la cliente est connectée, réunit les favoris du navigateur et ceux du compte.
let synchronise = false;
export async function synchroniserFavoris() {
  if (synchronise) return;
  synchronise = true;
  try {
    const locaux = lireFavoris();
    const r = await fetch("/api/favoris", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slugs: locaux }) }).then((x) => x.json());
    if (r.connecte && Array.isArray(r.favoris)) {
      const tous = [...new Set([...locaux, ...r.favoris])];
      if (tous.length !== locaux.length) ecrire(tous);
    }
  } catch {}
}
