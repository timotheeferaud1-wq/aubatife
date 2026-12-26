"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { offreNoelActive } from "@/lib/site";
import { usePathname } from "next/navigation";
import { nombreArticles } from "@/lib/panier";
import { lireFavoris } from "@/lib/favoris";
import Guirlande from "./Guirlande";
import Logo from "./Logo";
import FenetreConnexion from "./FenetreConnexion";

const PRINCIPAUX = [
  { href: "/", label: "Accueil" },
  { href: "/boutique", label: "Boutique" },
  { href: "/lookbook", label: "Mes idées d'associations" },
  { href: "/qui-suis-je", label: "Qui suis-je" },
];


const Icone = ({ d, titre }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden={!titre}>
    {titre && <title>{titre}</title>}
    {d}
  </svg>
);
const LOUPE = <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>;
const SAC = <><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>;
const COEUR = <path d="M12 20.3s-7.6-4.6-9.3-9.5C1.6 7.6 3.7 4.3 7 4.3c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.4 3.3 4.3 6.5-1.7 4.9-9.3 9.5-9.3 9.5Z" />;
const PROFIL = <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5" /></>;

export default function Entete({ categories = [] }) {
  const [connexion, setConnexion] = useState(false);
  // Icône profil : espace client si la cliente est connectée, sinon fenêtre de connexion sur place
  const ouvrirCompte = async (e) => {
    e?.preventDefault();
    const { client } = await fetch("/api/compte", { cache: "no-store" }).then((r) => r.json()).catch(() => ({}));
    if (client) window.location.href = "/compte";
    else setConnexion(true);
  };
  const familles = categories.filter((c) => !c.parent);
  const typesDe = (id) => categories.filter((c) => c.parent === id);
  const chemin = usePathname();
  const [ouvert, setOuvert] = useState(false);
  const [articles, setArticles] = useState(0);
  const [favoris, setFavoris] = useState(0);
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

  // Compteur des favoris
  useEffect(() => {
    const maj = () => setFavoris(lireFavoris().length);
    maj();
    window.addEventListener("favoris-maj", maj);
    window.addEventListener("storage", maj);
    return () => { window.removeEventListener("favoris-maj", maj); window.removeEventListener("storage", maj); };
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
  // Hauteur réelle de l'en-tête, pour que la photo d'accueil passe dessous (en-tête transparent)
  const barre = useRef(null);
  useEffect(() => {
    const el = barre.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const maj = () => document.documentElement.style.setProperty("--hauteur-entete", `${el.offsetHeight}px`);
    maj();
    const ro = new ResizeObserver(maj); ro.observe(el, { box: "border-box" });
    return () => ro.disconnect();
  }, []);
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
      <div className="annonce" data-nosnippet="">{offreNoelActive()
        ? <><span className="annonce-longue">Un foulard offert pour 2 pièces achetées, jusqu&apos;au 31 décembre · Livraison 3,99 €</span><span className="annonce-courte">Foulard offert dès 2 pièces · Livraison 3,99 €</span></>
        : <><span className="annonce-longue">Cousu main à la commande · Livraison 3,99 € · Retour sous 14 jours</span><span className="annonce-courte">Cousu main · Livraison 3,99 €</span></>}</div>
      <div role="banner" data-nosnippet="" ref={barre} className={`entete ${defile ? "defile" : ""}`}>
        <Guirlande />
        <button className={`burger ${ouvert ? "ouvert" : ""}`} onClick={() => setOuvert(!ouvert)} aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={ouvert}>
          <span /><span /><span />
        </button>

        <nav className="nav-gauche">
          {PRINCIPAUX.map((l) => (
            <Link key={l.href} href={l.href} className={`lien-nav ${actif(l.href) ? "actif" : ""}`}>{l.label}</Link>
          ))}
        </nav>

        <Link href="/" className="logo" aria-label="Aubatifé, accueil">
          <Logo />
        </Link>

        <nav className="nav-droite">
          <Link href="/recherche" className="icone-bouton" aria-label="Rechercher"><Icone d={LOUPE} /></Link>
          <Link href="/favoris" className="icone-bouton" aria-label={`Mes favoris, ${favoris} pièce${favoris > 1 ? "s" : ""}`}>
            <Icone d={COEUR} />
            {favoris > 0 && <span className="compteur compteur-doux" key={favoris}>{favoris}</span>}
          </Link>
          <a href="/compte" onClick={ouvrirCompte} className="icone-bouton cache-mobile" aria-label="Mon compte"><Icone d={PROFIL} /></a>
          {panier}
        </nav>
      </div>

      <div className={`voile ${ouvert ? "visible" : ""}`} onClick={() => setOuvert(false)} aria-hidden="true" />
      <section data-nosnippet="" className={`tiroir ${ouvert ? "ouvert" : ""}`} aria-hidden={!ouvert}>
        <div className="tiroir-haut">
          <Logo taille="petit" />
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
          {familles.map((f, i) => (
            <div key={f.id} className="tiroir-famille" style={{ "--i": i + PRINCIPAUX.length }}>
              <Link href={`/boutique?famille=${f.id}`} tabIndex={ouvert ? 0 : -1} className="tiroir-famille-nom">{f.nom}</Link>
              <div className="tiroir-types">
                {typesDe(f.id).map((t) => (
                  <Link key={t.id} href={`/boutique?famille=${f.id}&type=${t.id}`} tabIndex={ouvert ? 0 : -1}>{t.nom}</Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <div className="tiroir-bas">
          <Link href="/favoris" tabIndex={ouvert ? 0 : -1}>Mes favoris {favoris > 0 && `(${favoris})`}</Link>
          <a href="/compte" onClick={(e) => { setOuvert(false); ouvrirCompte(e); }} tabIndex={ouvert ? 0 : -1}>Mon compte</a>
          <Link href="/contact" tabIndex={ouvert ? 0 : -1}>Contact</Link>
          <Link href="/panier" tabIndex={ouvert ? 0 : -1}>Panier {articles > 0 && `(${articles})`}</Link>
        </div>
      </section>
      {connexion && <FenetreConnexion onFermer={() => setConnexion(false)} onConnecte={() => { window.location.href = "/compte"; }} />}
    </>
  );
}
