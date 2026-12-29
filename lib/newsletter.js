// Lettre de l'atelier (serveur uniquement) : abonnés gardés dans Supabase (table abonnes_newsletter)
// et copiés dans Brevo (liste BREVO_LISTE_NEWSLETTER, 2 par défaut) pour envoyer les campagnes.
// Le mail de bienvenue (modèle Brevo 5) part à chaque nouvel abonnement.
import { envoyerModele, MODELES } from "./email";
import { normaliserEmail, emailValide, texte } from "./comptes";
import { actionAbonne } from "./slack";

export const LISTE_NEWSLETTER = () => Number(process.env.BREVO_LISTE_NEWSLETTER || 2);

async function brevo(chemin, corps) {
  const cle = process.env.BREVO_API_KEY;
  if (!cle) return { ok: false };
  const res = await fetch(`https://api.brevo.com/v3${chemin}`, {
    method: "POST",
    headers: { "api-key": cle, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify(corps),
  }).catch(() => null);
  if (!res?.ok) console.error(`[newsletter] Brevo ${chemin} :`, res?.status, await res?.text().catch(() => ""));
  return { ok: !!res?.ok };
}

export async function estAbonne(db, email) {
  const { data } = await db.from("abonnes_newsletter").select("abonne").eq("email", normaliserEmail(email)).maybeSingle();
  return !!data?.abonne;
}

// Abonne une adresse. Renvoie { nouveau: true } si elle ne l'était pas (le mail de bienvenue est alors envoyé).
export async function abonner(db, { email: brut, prenom, nom, source = "pied_de_page", clientId = null }) {
  const email = normaliserEmail(brut);
  if (!emailValide(email)) return { erreur: "Entre une adresse e-mail valide." };
  const { data: existant } = await db.from("abonnes_newsletter").select("id, abonne, prenom, client_id").eq("email", email).maybeSingle();
  if (existant?.abonne) {
    if (clientId && !existant.client_id) await db.from("abonnes_newsletter").update({ client_id: clientId }).eq("id", existant.id);
    return { nouveau: false };
  }
  const ligne = {
    email, abonne: true, abonne_le: new Date().toISOString(), desabonne_le: null,
    prenom: texte(prenom, 80) || existant?.prenom || null,
    client_id: clientId || existant?.client_id || null,
    ...(existant ? {} : { source }),
  };
  const { error } = existant
    ? await db.from("abonnes_newsletter").update(ligne).eq("id", existant.id)
    : await db.from("abonnes_newsletter").insert(ligne);
  if (error) return { erreur: "L'inscription n'a pas pu être enregistrée." };

  await brevo("/contacts", {
    email, updateEnabled: true, emailBlacklisted: false, listIds: [LISTE_NEWSLETTER()],
    attributes: { ...(ligne.prenom ? { FIRSTNAME: ligne.prenom } : {}), ...(nom ? { LASTNAME: texte(nom, 80) } : {}) },
  });
  await envoyerModele({ modele: MODELES.bienvenue(), a: email, params: { prenom: ligne.prenom || "" }, copie: false }).catch(() => {});
  await actionAbonne({ email, prenom: ligne.prenom }, { pied_de_page: "pied de page", espace_client: "espace client", inscription: "à l'inscription" }[source] || source).catch(() => {});
  return { nouveau: true };
}

export async function desabonner(db, brut) {
  const email = normaliserEmail(brut);
  await db.from("abonnes_newsletter").update({ abonne: false, desabonne_le: new Date().toISOString() }).eq("email", email);
  await brevo(`/contacts/lists/${LISTE_NEWSLETTER()}/contacts/remove`, { emails: [email] });
  return { ok: true };
}
