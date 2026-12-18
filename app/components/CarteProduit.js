import Link from "next/link";
import { prix } from "@/lib/produits";
import BoutonFavori from "./BoutonFavori";

// couleurs : les autres coloris du même modèle (pastilles sous la photo)
export default function CarteProduit({ p, couleurs = [] }) {
  return (
    <Link href={`/boutique/${p.slug}`} className="carte anim">
      <div className="carte-image">
        <img src={p.images[0]} alt={p.nomComplet} loading="lazy" />
        {p.images[1] && <img className="carte-image-survol" src={p.images[1]} alt={`${p.nomComplet}, autre vue`} loading="lazy" />}
        {p.nouveau && <span className="badge">Nouveau</span>}
        <BoutonFavori slug={p.slug} nom={p.nomComplet} />
      </div>
      <span className="carte-titre">{p.nomComplet}</span>
      <span className="carte-bas">
        <span className="carte-prix">{prix(p.prix)}</span>
        {couleurs.length > 1 && (
          <span className="pastilles" aria-label={`${couleurs.length} couleurs`}>
            {couleurs.map((c) => <i key={c.slug} style={{ background: c.couleurHex }} />)}
          </span>
        )}
      </span>
    </Link>
  );
}
