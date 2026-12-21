import Link from "next/link";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { lireSessionPaiement, stripeActif } from "@/lib/stripe";
import { marquerPayee } from "@/lib/commandes";
import { detailCommande } from "@/lib/site";
import { jetonValide, texteMesures } from "@/lib/sur-mesure";
import PayerSurMesure from "./PayerSurMesure";

export const metadata = { title: "Ta pièce sur mesure", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const euros = (n) => Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

// Lien privé envoyé par e-mail quand l'atelier a validé une demande sur mesure : /sur-mesure/<jeton>
export default async function PageSurMesure({ params, searchParams }) {
  const { jeton } = await params;
  const { session_id } = await searchParams;
  if (!jetonValide(jeton)) notFound();
  const db = supabaseAdmin();
  let { data: c } = await db.from("commandes").select("*").eq("jeton_paiement", jeton).maybeSingle();
  if (!c) notFound();

  // Retour de Stripe : secours si le webhook n'est pas encore passé
  if (c.statut === "attente_paiement" && stripeActif() && /^cs_[\w]+$/.test(String(session_id || ""))) {
    const session = await lireSessionPaiement(session_id).catch(() => null);
    if (session?.payment_status === "paid" && String(session.client_reference_id) === String(c.id)) {
      c = (await marquerPayee(db, session).catch(() => null)) || c;
    }
  }

  const l = c.lignes?.[0] || {};
  const { sousTotal, livraison, total } = detailCommande(c);
  const payee = ["payee", "preparation", "expediee", "livree"].includes(c.statut);

  return (
    <main className="page page-etroite merci-demande sur-mesure-page">
      <span className="merci-etoile" aria-hidden="true">✶</span>
      <p className="merci-manuscrit">Sur mesure</p>
      <h1>{payee ? "C'est payé, merci !" : c.statut === "attente_paiement" ? "Ta pièce est validée" : c.statut === "sur_mesure_refusee" ? "Demande non retenue" : "Demande en cours de vérification"}</h1>

      <div className="merci-carte sur-mesure-recap">
        {l.image && <img src={l.image} alt="" width={96} height={120} />}
        <div>
          <p><strong>{l.nom}</strong>{l.quantite > 1 ? ` × ${l.quantite}` : ""}</p>
          <p>Pour {c.prenom} · {texteMesures(c.sur_mesure)}</p>
          {c.statut === "attente_paiement" || payee ? (
            <p>{euros(sousTotal)} + livraison {euros(livraison)} = <strong>{euros(total)}</strong></p>
          ) : null}
        </div>
      </div>

      {payee ? (
        <div className="merci-carte">
          <p>Commande n° <strong>{c.numero}</strong> confirmée. Je lance la couture de ta pièce : un récapitulatif part dans ta boîte mail, puis le numéro de suivi dès l&apos;envoi.</p>
        </div>
      ) : c.statut === "attente_paiement" ? (
        <>
          {c.sur_mesure_message && <div className="merci-carte"><p>« {c.sur_mesure_message} »</p></div>}
          <PayerSurMesure jeton={jeton} initial={{
            prenom: c.prenom || "", nom: c.nom_famille || "", telephone: c.telephone || "",
            adresse_rue: c.adresse_rue || "", adresse_complement: c.adresse_complement || "", code_postal: c.code_postal || "", ville: c.ville || "",
          }} />
        </>
      ) : c.statut === "sur_mesure_refusee" ? (
        <div className="merci-carte"><p>{c.sur_mesure_message || "Je ne peux pas réaliser cette demande."} Tu n&apos;as rien payé. Écris-moi à contact@aubatife.fr si tu veux en parler.</p></div>
      ) : (
        <div className="merci-carte"><p>Je vérifie tes mesures. Tu recevras un e-mail avec le lien pour payer dès que c&apos;est validé.</p></div>
      )}
      <Link href="/boutique" className="bouton bouton-clair">Retour à la boutique</Link>
    </main>
  );
}
