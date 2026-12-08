import { meta } from "@/lib/site";
export const metadata = meta({ titre: "Conditions générales de vente", chemin: "/cgv" });

const ARTICLES = [
  ["Objet", "Les présentes conditions régissent les ventes réalisées sur le site Aubatifé. Toute commande implique leur acceptation."],
  ["Produits", "Les pièces sont fabriquées à la main, souvent à la commande. De légères variations de couleur ou de finition peuvent exister et font le charme de chaque création."],
  ["Prix", "Les prix sont indiqués en euros, toutes taxes comprises. Les frais de livraison en France sont inclus dans le prix : aucun frais de port n'est ajouté au moment de la commande."],
  ["Commande et paiement", "La commande est confirmée après réception du paiement. Un e-mail récapitulatif est envoyé à l'acheteur."],
  ["Délais de fabrication et de livraison", "Comptez 2 à 3 semaines de fabrication pour une pièce cousue à la commande (48 h pour une pièce en stock), puis 2 à 4 jours de livraison en France."],
  ["Droit de rétractation", "Vous disposez de 14 jours après réception pour exercer votre droit de rétractation, sauf pour les pièces personnalisées ou faites sur mesure."],
  ["Contact", "Pour toute question, utilisez la page contact du site."],
];

export default function CGV() {
  return (
    <main className="page page-etroite texte-long">
      <h1>Conditions générales de vente</h1>
      <p className="note">Modèle provisoire, à faire valider avant l&apos;ouverture de la boutique.</p>
      {ARTICLES.map(([titre, texte], i) => (
        <section key={titre}>
          <h2>{i + 1}. {titre}</h2>
          <p>{texte}</p>
        </section>
      ))}
    </main>
  );
}
