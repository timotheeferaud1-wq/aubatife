import Link from "next/link";
import { meta } from "@/lib/site";

export const metadata = meta({
  titre: "Livraison et retours",
  description: "Frais de port inclus en France. Pièces en stock expédiées sous 48 h, pièces cousues à la commande en 2 à 3 semaines. Droit de rétractation de 14 jours.",
  chemin: "/livraison-retours",
});

export default function LivraisonRetours() {
  return (
    <main className="page page-etroite texte-long">
      <h1>Livraison et retours</h1>

      <section>
        <h2>Frais de port</h2>
        <p>Les frais de livraison en France sont inclus dans le prix affiché : rien ne s&apos;ajoute au moment de la commande.</p>
      </section>

      <section>
        <h2>Délais</h2>
        <p>
          Les pièces en stock sont expédiées sous 48 h. Les autres tailles sont coupées et cousues à la main une fois la
          commande passée : comptez 2 à 3 semaines de fabrication, puis 2 à 4 jours de livraison.
        </p>
        <p>Une date précise pour un anniversaire ou une naissance ? <Link href="/contact" className="lien-souligne">Écrivez-moi avant de commander</Link>, je vous dis si c&apos;est possible.</p>
      </section>

      <section>
        <h2>Tailles</h2>
        <p>Chaque fiche produit a son guide des tailles. Entre deux tailles, prenez la plus grande : les revers et les élastiques font le reste.</p>
      </section>

      <section>
        <h2>Retours et rétractation</h2>
        <p>
          Vous disposez de 14 jours après réception pour changer d&apos;avis, sauf pour les pièces personnalisées ou faites sur
          mesure. Prévenez-moi via la <Link href="/contact" className="lien-souligne">page contact</Link>, puis renvoyez la pièce
          non portée et non lavée. Les frais de retour sont à votre charge. Le remboursement est fait sous 14 jours après réception du retour.
        </p>
      </section>
    </main>
  );
}
