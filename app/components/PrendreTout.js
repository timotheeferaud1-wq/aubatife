"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ajouterAuPanier } from "@/lib/panier";
import { prix } from "@/lib/produits";
import { tarifTenue } from "@/lib/offre";
import { dispo } from "./AjoutPanier";

const taillesOk = (p) => p.tailles.filter((t) => dispo(p.stock, p.surCommande, t).ok);

// « Je prends tout » : toute la tenue d'un coup, avec une taille à choisir pour chaque pièce.
export default function PrendreTout({ pieces, titre, className = "bouton-plein" }) {
  const enVente = pieces.filter((p) => taillesOk(p).length > 0);
  const [ouvert, setOuvert] = useState(false);
  const [tailles, setTailles] = useState({});
  const [sans, setSans] = useState([]); // pièces que la cliente ne veut pas
  const [essai, setEssai] = useState(false);
  const [ajoute, setAjoute] = useState(false);
  const declencheur = useRef(null);
  const volet = useRef(null);

  const tailleDe = (p) => tailles[p.slug] || (p.tailles.length === 1 ? p.tailles[0] : null);
  const prises = enVente.filter((p) => !sans.includes(p.slug));
  const manque = prises.filter((p) => !tailleDe(p));
  const { total, offert } = tarifTenue(prises);

  function ouvrir() { setAjoute(false); setEssai(false); setSans([]); setOuvert(true); }
  function fermer() { setOuvert(false); setTimeout(() => declencheur.current?.focus(), 30); }

  useEffect(() => {
    if (!ouvert) return;
    const echap = (e) => e.key === "Escape" && fermer();
    document.addEventListener("keydown", echap);
    const debordement = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => volet.current?.querySelector("button")?.focus(), 30);
    return () => { document.removeEventListener("keydown", echap); document.body.style.overflow = debordement; };
  }, [ouvert]);

  // La première taille choisie est proposée aux pièces qui n'en ont pas encore ; chacune reste modifiable.
  function choisir(piece, t) {
    setTailles((avant) => {
      const apres = { ...avant, [piece.slug]: t };
      enVente.forEach((p) => { if (!apres[p.slug] && taillesOk(p).includes(t)) apres[p.slug] = t; });
      return apres;
    });
  }

  function valider() {
    setEssai(true);
    if (manque.length) {
      volet.current?.querySelector(`[data-piece="${manque[0].slug}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    prises.forEach((p) => ajouterAuPanier(p.slug, tailleDe(p), 1, "look"));
    setAjoute(true);
  }

  if (enVente.length < 2) return null;
  const s = prises.length > 1 ? "s" : "";

  return (
    <>
      <button type="button" ref={declencheur} className={`bouton ${className} prendre-tout`} aria-haspopup="dialog" onClick={ouvrir}>
        Je prends tout · {prix(tarifTenue(enVente).total)}
      </button>
      {ouvert && createPortal(
        <div className="volet-voile" onClick={(e) => e.target === e.currentTarget && fermer()}>
          <div className="volet volet-tenue" role="dialog" aria-modal="true" aria-label={`Je prends tout : ${titre}`} ref={volet}>
            <span className="volet-poignee" aria-hidden="true" />
            <div className="volet-tete">
              <h2>{ajoute ? "C'est dans ton panier" : "Choisis les tailles"}</h2>
              <button type="button" className="volet-icone" onClick={fermer} aria-label="Fermer">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>

            <ul className="tenue-pieces">
              {(ajoute ? prises : enVente).map((p) => {
                const retiree = sans.includes(p.slug);
                const oubli = essai && !retiree && !tailleDe(p);
                return (
                  <li key={p.slug} data-piece={p.slug} className={retiree ? "retiree" : ""}>
                    <div className="tenue-piece">
                      <img src={p.detoure || p.images[0]} alt="" loading="lazy" />
                      <div>
                        <strong>{p.nomComplet}</strong>
                        <span>{p.slug === offert ? <><s>{prix(p.prix)}</s> <strong className="prix-offert">Offert</strong></> : prix(p.prix)}{ajoute || p.tailles.length === 1 ? ` · ${tailleDe(p)}` : ""}</span>
                      </div>
                      {!ajoute && (
                        <button type="button" className="volet-lien" aria-label={`${retiree ? "Remettre" : "Retirer"} ${p.nomComplet}`}
                          onClick={() => setSans((x) => (retiree ? x.filter((y) => y !== p.slug) : [...x, p.slug]))}>
                          {retiree ? "Remettre" : "Retirer"}
                        </button>
                      )}
                    </div>
                    {!ajoute && !retiree && p.tailles.length > 1 && (
                      <div className="tenue-tailles" role="group" aria-label={`Taille pour ${p.nomComplet}`}>
                        {p.tailles.map((t) => (
                          <button key={t} type="button" disabled={!taillesOk(p).includes(t)} aria-pressed={tailleDe(p) === t}
                            className={tailleDe(p) === t ? "actif" : ""} onClick={() => choisir(p, t)}>{t}</button>
                        ))}
                      </div>
                    )}
                    {oubli && <p className="volet-erreur" role="alert">Choisis une taille.</p>}
                  </li>
                );
              })}
            </ul>

            <div className="tenue-pied">
              {ajoute ? (
                <>
                  <Link href="/panier" className="volet-valider" onClick={() => setOuvert(false)}>Voir mon panier</Link>
                  <button type="button" className="volet-lien" onClick={fermer}>Continuer mes achats</button>
                </>
              ) : (
                <button type="button" className="volet-valider" onClick={valider} disabled={!prises.length}>
                  {prises.length ? `Ajouter ${prises.length} pièce${s} · ${prix(total)}` : "Aucune pièce choisie"}
                </button>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
