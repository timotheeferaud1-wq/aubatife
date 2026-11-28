import Link from "next/link";
import { prix } from "@/lib/produits";

export default function CarteProduit({ p }) {
  return (
    <Link href={`/boutique/${p.slug}`} className="carte">
      <div className="carte-image" style={{ background: p.fond }}>
        <img src={p.image} alt={p.nom} />
      </div>
      <span className="carte-titre">{p.nom}</span>
      <span className="carte-prix">{prix(p.prix)}</span>
    </Link>
  );
}
