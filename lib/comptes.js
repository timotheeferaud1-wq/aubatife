// Comptes clients (serveur uniquement) : mots de passe, codes par e-mail, sessions.
// Rien de sensible n'est stocké en clair : mots de passe en scrypt, codes et jetons en empreinte HMAC.
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { cleSecrete } from "./supabase-admin";
import { actionRecrue } from "./slack";

export const COOKIE = "ohb_session";
const DUREE_SESSION_JOURS = 30;
const DUREE_CODE_MIN = 10;
const ESSAIS_CODE = 5;
const ECHECS_AVANT_BLOCAGE = 5;
const BLOCAGE_MIN = 15;

export const normaliserEmail = (v) => String(v ?? "").trim().toLowerCase().slice(0, 200);
export const emailValide = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
export const texte = (v, max = 200) => String(v ?? "").trim().slice(0, max);

const poivre = () => process.env.SESSION_SECRET || cleSecrete() || "";
const empreinte = (v) => crypto.createHmac("sha256", poivre()).update(String(v)).digest("hex");
const egaux = (a, b) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

// Mots de passe ---------------------------------------------------------------

export const motDePasseValide = (m) => typeof m === "string" && m.length >= 8 && m.length <= 200;

export function hacherMotDePasse(motDePasse) {
  const sel = crypto.randomBytes(16);
  const hache = crypto.scryptSync(motDePasse, sel, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${sel.toString("base64")}$${hache.toString("base64")}`;
}

export function verifierMotDePasse(motDePasse, stocke) {
  if (!stocke || typeof motDePasse !== "string") return false;
  const [algo, N, r, p, sel, hache] = stocke.split("$");
  if (algo !== "scrypt") return false;
  const attendu = Buffer.from(hache, "base64");
  const calcule = crypto.scryptSync(motDePasse, Buffer.from(sel, "base64"), attendu.length, { N: +N, r: +r, p: +p });
  return crypto.timingSafeEqual(attendu, calcule);
}

// Clients -----------------------------------------------------------------------

export const CHAMPS_PUBLICS = "id, email, prenom, nom, telephone, adresse_rue, adresse_complement, code_postal, ville, email_verifie_le, actif, created_at";

// Trouve le compte d'une adresse e-mail, ou le crée (sans mot de passe) à la première demande.
// Les coordonnées ne remplacent celles d'un compte que si son titulaire ne l'a pas encore activé.
export async function trouverOuCreerClient(db, infos) {
  const email = normaliserEmail(infos.email);
  const { data: existant, error } = await db.from("clients").select("id, mot_de_passe_hash").eq("email", email).maybeSingle();
  if (error) throw error;
  const coordonnees = {
    prenom: infos.prenom, nom: infos.nom, telephone: infos.telephone,
    adresse_rue: infos.adresse_rue, adresse_complement: infos.adresse_complement || null,
    code_postal: infos.code_postal, ville: infos.ville,
  };
  if (existant) {
    if (!existant.mot_de_passe_hash) await db.from("clients").update(coordonnees).eq("id", existant.id);
    return { id: existant.id, nouveau: false, active: !!existant.mot_de_passe_hash };
  }
  const { data, error: errCreation } = await db.from("clients").insert({ email, ...coordonnees }).select("id").single();
  if (errCreation) throw errCreation;
  await actionRecrue({ email, prenom: infos.prenom, nom: infos.nom }, "à sa première commande").catch(() => {});
  return { id: data.id, nouveau: true, active: false };
}

// Codes à usage unique ------------------------------------------------------------

export async function creerCode(db, clientId) {
  const ilYa = (min) => new Date(Date.now() - min * 60e3).toISOString();
  const { data: recents } = await db.from("codes_verification").select("created_at").eq("client_id", clientId).gte("created_at", ilYa(60)).order("created_at", { ascending: false });
  if (recents?.[0] && Date.now() - new Date(recents[0].created_at).getTime() < 45e3) {
    return { erreur: "Un code vient d'être envoyé. Patiente quelques secondes avant d'en redemander un." };
  }
  if ((recents?.length || 0) >= 6) return { erreur: "Trop de codes demandés. Réessaie dans une heure." };

  // Un seul code valable à la fois
  await db.from("codes_verification").update({ utilise: true }).eq("client_id", clientId).eq("utilise", false);
  const code = String(crypto.randomInt(0, 1e6)).padStart(6, "0");
  await db.from("codes_verification").insert({
    client_id: clientId, code_hash: empreinte(`${clientId}:${code}`),
    expire_le: new Date(Date.now() + DUREE_CODE_MIN * 60e3).toISOString(),
  });
  return { code };
}

export async function verifierCode(db, clientId, code) {
  const { data: c } = await db.from("codes_verification").select("id, code_hash, expire_le, tentatives")
    .eq("client_id", clientId).eq("utilise", false).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!c || new Date(c.expire_le) < new Date()) return { erreur: "Ce code a expiré. Demande un nouveau code." };
  if (c.tentatives >= ESSAIS_CODE) return { erreur: "Trop d'essais. Demande un nouveau code." };
  const bon = egaux(empreinte(`${clientId}:${String(code).trim()}`), c.code_hash);
  await db.from("codes_verification").update({ tentatives: c.tentatives + 1, utilise: bon }).eq("id", c.id);
  if (!bon) return { erreur: `Code incorrect (${ESSAIS_CODE - c.tentatives - 1} essai(s) restant(s)).` };
  return { ok: true };
}

// Connexion par mot de passe, avec blocage temporaire après plusieurs échecs
export async function connecterParMotDePasse(db, email, motDePasse) {
  const refus = { erreur: "E-mail ou mot de passe incorrect." };
  const { data: c } = await db.from("clients").select("id, mot_de_passe_hash, actif, echecs_connexion, bloque_jusqua").eq("email", normaliserEmail(email)).maybeSingle();
  if (!c || !c.mot_de_passe_hash) return refus;
  if (!c.actif) return { erreur: "Ce compte a été désactivé. Écris-nous à contact@aubatife.fr pour le réactiver." };
  if (c.bloque_jusqua && new Date(c.bloque_jusqua) > new Date()) {
    return { erreur: "Trop d'essais. Réessaie dans quelques minutes, ou utilise « Mot de passe oublié »." };
  }
  if (!verifierMotDePasse(motDePasse, c.mot_de_passe_hash)) {
    const echecs = c.echecs_connexion + 1;
    await db.from("clients").update({
      echecs_connexion: echecs >= ECHECS_AVANT_BLOCAGE ? 0 : echecs,
      bloque_jusqua: echecs >= ECHECS_AVANT_BLOCAGE ? new Date(Date.now() + BLOCAGE_MIN * 60e3).toISOString() : null,
    }).eq("id", c.id);
    return refus;
  }
  await db.from("clients").update({ echecs_connexion: 0, bloque_jusqua: null, derniere_connexion: new Date().toISOString() }).eq("id", c.id);
  return { clientId: c.id };
}

// Sessions ------------------------------------------------------------------------

export async function ouvrirSession(db, clientId) {
  const jeton = crypto.randomBytes(32).toString("base64url");
  const expire = new Date(Date.now() + DUREE_SESSION_JOURS * 864e5);
  await db.from("sessions_clients").delete().eq("client_id", clientId).lt("expire_le", new Date().toISOString());
  await db.from("sessions_clients").insert({ client_id: clientId, jeton_hash: empreinte(jeton), expire_le: expire.toISOString() });
  (await cookies()).set(COOKIE, jeton, { httpOnly: true, secure: true, sameSite: "lax", path: "/", expires: expire });
}

export async function fermerSession(db) {
  const magasin = await cookies();
  const jeton = magasin.get(COOKIE)?.value;
  if (jeton) await db.from("sessions_clients").delete().eq("jeton_hash", empreinte(jeton));
  magasin.delete(COOKIE);
}

// Client de la session en cours (compte actif uniquement), ou null
export async function clientConnecte(db) {
  const jeton = (await cookies()).get(COOKIE)?.value;
  if (!jeton) return null;
  const { data: s } = await db.from("sessions_clients").select("client_id, expire_le").eq("jeton_hash", empreinte(jeton)).maybeSingle();
  if (!s || new Date(s.expire_le) < new Date()) return null;
  const { data: c } = await db.from("clients").select(`${CHAMPS_PUBLICS}, mot_de_passe_hash`).eq("id", s.client_id).maybeSingle();
  if (!c || !c.actif) return null;
  const { mot_de_passe_hash, ...client } = c;
  return { ...client, aMotDePasse: !!mot_de_passe_hash };
}
