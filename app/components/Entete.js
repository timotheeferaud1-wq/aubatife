"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { nombreArticles } from "@/lib/panier";

const PRINCIPAUX = [
  { href: "/", label: "Accueil" },
  { href: "/boutique", label: "Boutique" },
  { href: "/essayage", label: "Essayage" },
  { href: "/qui-suis-je", label: "Qui suis-je" },
];
const SECONDAIRES = [
  { href: "/boutique?categorie=bloomers", label: "Bloomers & collants" },
  { href: "/boutique?categorie=pantalons", label: "Pantalons" },
  { href: "/boutique?categorie=hauts", label: "Hauts" },
  { href: "/boutique?categorie=accessoires", label: "Accessoires" },
];

const Icone = ({ d, titre }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden={!titre}>
    {titre && <title>{titre}</title>}
    {d}
  </svg>
);
const LOUPE = <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>;
const SAC = <><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>;
const PROFIL = <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5" /></>;

export default function Entete() {
  const chemin = usePathname();
  const [ouvert, setOuvert] = useState(false);
  const [articles, setArticles] = useState(0);
  const [defile, setDefile] = useState(false);

  const actif = (href) => (href === "/" ? chemin === "/" : chemin.startsWith(href.split("?")[0]));

  // Compteur du panier
  useEffect(() => {
    const maj = () => setArticles(nombreArticles());
    maj();
    window.addEventListener("panier-maj", maj);
    window.addEventListener("storage", maj);
    return () => { window.removeEventListener("panier-maj", maj); window.removeEventListener("storage", maj); };
  }, []);

  // Ombre sous l'entête quand on défile
  useEffect(() => {
    const surDefilement = () => setDefile(window.scrollY > 10);
    surDefilement();
    window.addEventListener("scroll", surDefilement, { passive: true });
    return () => window.removeEventListener("scroll", surDefilement);
  }, []);

  // Ferme le menu quand on change de page ; bloque le défilement quand il est ouvert
  useEffect(() => setOuvert(false), [chemin]);
  useEffect(() => {
    document.body.style.overflow = ouvert ? "hidden" : "";
    const echap = (e) => e.key === "Escape" && setOuvert(false);
    window.addEventListener("keydown", echap);
    return () => window.removeEventListener("keydown", echap);
  }, [ouvert]);

  const panier = (
    <Link href="/panier" className="icone-bouton icone-panier" aria-label={`Panier, ${articles} article${articles > 1 ? "s" : ""}`}>
      <Icone d={SAC} />
      {articles > 0 && <span className="compteur" key={articles}>{articles}</span>}
    </Link>
  );

  return (
    <>
      <div className="annonce">Nouvelle collection velours · Cousu main, à la commande</div>
      <header className={`entete ${defile ? "defile" : ""}`}>
        <button className={`burger ${ouvert ? "ouvert" : ""}`} onClick={() => setOuvert(!ouvert)} aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={ouvert}>
          <span /><span /><span />
        </button>

        <nav className="nav-gauche">
          {PRINCIPAUX.map((l) => (
            <Link key={l.href} href={l.href} className={`lien-nav ${actif(l.href) ? "actif" : ""}`}>{l.label}</Link>
          ))}
        </nav>

        <Link href="/" className="logo">Aubatifé</Link>

        <nav className="nav-droite">
          <Link href="/recherche" className="icone-bouton" aria-label="Rechercher"><Icone d={LOUPE} /></Link>
          <Link href="/connexion" className="icone-bouton cache-mobile" aria-label="Mon compte"><Icone d={PROFIL} /></Link>
          {panier}
        </nav>
      </header>

      <div className={`voile ${ouvert ? "visible" : ""}`} onClick={() => setOuvert(false)} aria-hidden="true" />
      <aside className={`tiroir ${ouvert ? "ouvert" : ""}`} aria-hidden={!ouvert}>
        <div className="tiroir-haut">
          <span className="logo">Aubatifé</span>
          <button className="tiroir-fermer" onClick={() => setOuvert(false)} aria-label="Fermer le menu">×</button>
        </div>
        <nav className="tiroir-principal">
          {PRINCIPAUX.map((l, i) => (
            <Link key={l.href} href={l.href} style={{ "--i": i }} className={actif(l.href) ? "actif" : ""} tabIndex={ouvert ? 0 : -1}>
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="surtitre tiroir-titre">La collection</p>
        <nav className="tiroir-secondaire">
          {SECONDAIRES.map((l, i) => (
            <Link key={l.href} href={l.href} style={{ "--i": i + PRINCIPAUX.length }} tabIndex={ouvert ? 0 : -1}>{l.label}</Link>
          ))}
        </nav>
        <div className="tiroir-bas">
          <Link href="/connexion" tabIndex={ouvert ? 0 : -1}>Mon compte</Link>
          <Link href="/contact" tabIndex={ouvert ? 0 : -1}>Contact</Link>
          <Link href="/panier" tabIndex={ouvert ? 0 : -1}>Panier {articles > 0 && `(${articles})`}</Link>
        </div>
      </aside>
    </>
  );
}
