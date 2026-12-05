"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Bouton flottant présent partout : propose de composer un look si on hésite.
const MASQUE = ["/looks", "/studio", "/atelier", "/panier", "/connexion", "/compte"];

export default function BoutonLook() {
  const chemin = usePathname();
  if (MASQUE.some((m) => chemin.startsWith(m))) return null;
  const avec = chemin.startsWith("/boutique/") ? `?avec=${chemin.split("/")[2]}` : "";
  return (
    <Link href={`/looks${avec}`} className="bouton-look-flottant">
      <span aria-hidden="true">✨</span> {avec ? "Associer cette pièce" : "Une idée de look ?"}
    </Link>
  );
}
