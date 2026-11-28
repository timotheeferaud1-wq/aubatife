"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const GAUCHE = [
  { href: "/", label: "Accueil" },
  { href: "/boutique", label: "Boutique" },
  { href: "/essayage", label: "Essayage" },
  { href: "/qui-suis-je", label: "Qui suis-je" },
];
const DROITE = [
  { href: "/recherche", label: "Rechercher" },
  { href: "/connexion", label: "Se connecter" },
  { href: "/panier", label: "Panier" },
];

export default function Entete() {
  const chemin = usePathname();
  const actif = (href) => (href === "/" ? chemin === "/" : chemin.startsWith(href));
  const lien = (l) => (
    <Link key={l.href} href={l.href} className={actif(l.href) ? "actif" : ""}>
      {l.label}
    </Link>
  );

  return (
    <>
      <div className="annonce">Nouvelle collection velours · Cousu main, à la commande</div>
      <header className="entete">
        <nav className="nav-gauche">{GAUCHE.map(lien)}</nav>
        <Link href="/" className="logo">Aubatifé</Link>
        <nav className="nav-droite">{DROITE.map(lien)}</nav>
      </header>
    </>
  );
}
