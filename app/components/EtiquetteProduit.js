import Link from "next/link";
import { prix } from "@/lib/produits";

// Petite étiquette façon Instagram, posée juste sous le point touché (ou au-dessus s'il est tout en bas).
// Un clic sur l'étiquette ouvre la fiche du produit.
export default function EtiquetteProduit({ produit, x, y }) {
  const dessus = y > 82;
  const cote = x < 28 ? "gauche" : x > 72 ? "droite" : "centre";
  return (
    <Link
      href={`/boutique/${produit.slug}`}
      className={`etiquette-produit ${cote} ${dessus ? "dessus" : "dessous"}`}
      style={{ left: `${x}%`, top: `${y}%` }}
      aria-label={`Voir ${produit.nomComplet}`}
    >
      <span className="etiquette-nom">{produit.nomComplet}</span>
      <span className="etiquette-prix">{prix(produit.prix)}</span>
      <span className="etiquette-fleche" aria-hidden="true">›</span>
    </Link>
  );
}
