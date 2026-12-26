import Link from "next/link";
import Image from "next/image";
import { prix } from "@/lib/produits";
import BoutonFavori from "./BoutonFavori";

// couleurs : les autres coloris du même modèle (pastilles sous la photo)
const TAILLES_IMG = "(max-width: 760px) 50vw, (max-width: 1200px) 33vw, 25vw";
// Nom court sur la carte : sans la couleur ni « velours côtelé » (déjà dans la fiche)
export const nomCourt = (p) => p.nomComplet.replace(new RegExp(`\\s*${p.couleurLabel}$`, "i"), "").replace(/\s+(en\s+)?velours côtelé/i, "");

export default function CarteProduit({ p, couleurs = [] }) {
  return (
    <Link href={`/boutique/${p.slug}`} className="carte anim">
      <div className="carte-image">
        <Image src={p.images[0]} alt={p.nomComplet} width={800} height={1000} sizes={TAILLES_IMG} />
        {p.images[1] && <Image className="carte-image-survol" src={p.images[1]} alt={`${p.nomComplet}, autre vue`} width={800} height={1000} sizes={TAILLES_IMG} />}
        {p.nouveau && <span className="badge">Nouveau</span>}
        <BoutonFavori slug={p.slug} nom={p.nomComplet} />
      </div>
      <span className="carte-titre">{nomCourt(p)}</span>
      <span className="carte-couleur carte-couleur-ligne">{p.couleurLabel}</span>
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
