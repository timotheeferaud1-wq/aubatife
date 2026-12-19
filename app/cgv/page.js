export const metadata = {
  title: "Conditions générales de vente",
  description: "Conditions générales de vente d'Aubatifé : commande, paiement, délais de fabrication et de livraison, droit de rétractation.",
  alternates: { canonical: "/cgv" },
};

const ARTICLES = [
  ["Objet", "Les présentes conditions régissent les ventes réalisées sur le site Aubatifé. Toute commande implique leur acceptation."],
  ["Produits", "Les pièces sont fabriquées à la main, souvent à la commande. De légères variations de couleur ou de finition peuvent exister et font le charme de chaque création."],
  ["Prix", "Les prix sont indiqués en euros, toutes taxes comprises. Des frais de livraison de 3,99 € TTC sont ajoutés à chaque commande livrée en France, quel que soit le nombre de pièces. Ils sont affichés dans le panier et sur la page de paiement avant la validation de la commande."],
  ["Commande et paiement", "La commande est confirmée après réception du paiement. Un e-mail récapitulatif est envoyé à l'acheteur."],
  ["Délais de fabrication et de livraison", "Comptez environ deux semaines de fabrication avant l'expédition, puis le délai du transporteur."],
  ["Droit de rétractation", "Vous disposez de 14 jours après réception pour exercer votre droit de rétractation et retourner ou échanger une pièce. Seules en sont exclues les pièces faites à vos mesures ou personnalisées à votre demande (prénom brodé, modification de coupe…)."],
  ["Contact", "Pour toute question : contact@aubatife.fr ou la page contact du site."],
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
