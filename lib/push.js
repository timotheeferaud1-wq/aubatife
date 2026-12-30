// Notifications push de l'admin (serveur uniquement), en plus de Slack.
// La clé d'envoi (VAPID) est créée à la première utilisation et reste dans la table push_cles.
import * as webpush from "web-push";
import { supabaseAdmin } from "./supabase-admin";
import { versNotification } from "./push-message";

export const CANAUX_PUSH = ["ventes", "chaud", "attentes"];
const CONTACT = "mailto:contact@aubatife.fr";

export async function clesPush(db) {
  const lire = async () => {
    const { data, error } = await db.from("push_cles").select("publique, privee").eq("id", 1).maybeSingle();
    if (error) throw error;
    return data;
  };
  const existantes = await lire();
  if (existantes) return existantes;
  const k = webpush.generateVAPIDKeys();
  // Deux demandes simultanées : la première gagne, on relit toujours la clé enregistrée.
  const { error } = await db.from("push_cles").upsert({ id: 1, publique: k.publicKey, privee: k.privateKey }, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw error;
  return lire();
}

async function pousser(db, abonnes, notif) {
  if (!abonnes.length) return { envoyes: 0, erreurs: [] };
  const cles = await clesPush(db);
  const erreurs = [];
  let envoyes = 0;
  await Promise.all(abonnes.map(async (a) => {
    try {
      await webpush.sendNotification({ endpoint: a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, JSON.stringify(notif), {
        vapidDetails: { subject: CONTACT, publicKey: cles.publique, privateKey: cles.privee },
        TTL: 86400, urgency: "high", timeout: 5000,
      });
      envoyes++;
    } catch (e) {
      // Appareil désabonné ou app supprimée : on l'oublie.
      if (e.statusCode === 404 || e.statusCode === 410) await db.from("push_abonnements").delete().eq("endpoint", a.endpoint);
      console.error("[push] envoi refusé :", e.statusCode || "", e.body || e.message);
      erreurs.push(String(e.statusCode || e.message));
    }
  }));
  return { envoyes, erreurs };
}

// Appelé pour chaque message Slack. Ne lève jamais d'erreur.
export async function envoyerPush(canal, message) {
  try {
    const db = supabaseAdmin();
    const { data, error } = await db.from("push_abonnements").select("endpoint, p256dh, auth").contains("canaux", [canal]);
    if (error) throw error;
    return await pousser(db, data || [], versNotification(canal, message));
  } catch (e) {
    console.error("[push] envoi impossible :", e.message);
    return { envoyes: 0, erreurs: [e.message] };
  }
}

export async function testerPush(db, endpoint) {
  const { data } = await db.from("push_abonnements").select("endpoint, p256dh, auth").eq("endpoint", endpoint);
  if (!data?.length) return { envoyes: 0, erreurs: ["appareil non abonné"] };
  return pousser(db, data, { titre: "🧪 Échauffement !", corps: "Les notifications Aubatifé marchent sur cet appareil.", url: "/admin" });
}
