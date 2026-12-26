import Link from "next/link";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { lireSessionPaiement, stripeActif } from "@/lib/stripe";
import { marquerPayee } from "@/lib/commandes";
import ViderPanier from "./ViderPanier";

export const metadata = { title: "Merci", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const euros = (n) => Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

// Retour de Stripe après le paiement : /panier/merci?session_id=cs_…
export default async function Merci({ searchParams }) {
  const { session_id } = await searchParams;
  let session = null, commande = null, compteActif = false;

  if (stripeActif() && /^cs_[\w]+$/.test(String(session_id || ""))) {
    const db = supabaseAdmin();
    session = await lireSessionPaiement(session_id).catch(() => null);
    if (session) {
      // Secours si le webhook n'est pas encore passé : on valide la commande ici (une seule fois)
      if (session.payment_status === "paid") await marquerPayee(db, session).catch(() => null);
      const id = session.client_reference_id || session.metadata?.commande_id;
      const { data } = await db.from("commandes").select("numero, total, email, statut, client_id").eq("id", id).maybeSingle();
      commande = data;
      if (commande?.client_id) {
        const { data: k } = await db.from("clients").select("mot_de_passe_hash").eq("id", commande.client_id).maybeSingle();
        compteActif = Boolean(k?.mot_de_passe_hash);
      }
    }
  }

  if (!commande) {
    return (
      <main className="page page-etroite merci-demande">
        <h1>Paiement introuvable</h1>
        <div className="merci-carte">
          <p>Nous n&apos;avons pas retrouvé ce paiement. Si ta carte a été débitée, écris-moi à contact@aubatife.fr avec ton nom : je retrouve ta commande tout de suite.</p>
        </div>
        <Link href="/panier" className="bouton bouton-clair">Retour au panier</Link>
      </main>
    );
  }

  const payee = session.payment_status === "paid";
  return (
    <main className="page page-etroite merci-demande">
      <ViderPanier />
      <span className="merci-etoile" aria-hidden="true">✶</span>
      <p className="merci-manuscrit">Merci !</p>
      <h1>{payee ? "Ta commande est confirmée." : "Ton paiement est en cours de validation."}</h1>
      <div className="merci-carte">
        <p>
          Commande n° <strong>{commande.numero}</strong> · {euros(commande.total)}{payee ? " payés" : ""}, livraison comprise.
          Un récapitulatif part dans ta boîte mail (pense à regarder les indésirables).
        </p>
        <p>{payee
          ? "Je commence la couture de tes pièces : compte 1 à 2 semaines de fabrication, puis la livraison. Tu recevras un mail avec le numéro de suivi dès l'envoi du colis."
          : "Ta banque n'a pas encore confirmé le paiement. Dès qu'elle le fait, ta commande passe en couture et tu reçois le récapitulatif par mail."}</p>
      </div>
      {!compteActif ? (
        <div className="merci-carte merci-compte">
          <p><strong>Ton espace client est prêt.</strong> Active-le pour suivre ta commande : un code te sera envoyé par e-mail, puis tu choisiras ton mot de passe.</p>
          <Link href={`/compte?email=${encodeURIComponent(commande.email)}`} className="bouton bouton-plein">Activer mon espace client</Link>
        </div>
      ) : (
        <Link href="/compte" className="bouton bouton-plein">Suivre ma commande dans mon espace</Link>
      )}
      <Link href="/boutique" className="bouton bouton-clair">Retour à la boutique</Link>
    </main>
  );
}
