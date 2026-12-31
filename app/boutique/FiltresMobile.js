"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";

const TRIS = [["vedette", "En vedette"], ["nouveautes", "Nouveautés"], ["prix-asc", "Prix croissant"], ["prix-desc", "Prix décroissant"]];

// Téléphone : un seul bouton « Filtrer et trier » qui ouvre une feuille depuis le bas de l'écran.
export default function FiltresMobile({ couleurs, motifs = [], couleur, tri, liens, compte }) {
  const [ouvert, setOuvert] = useState(false);
  useEffect(() => { document.body.style.overflow = ouvert ? "hidden" : ""; return () => { document.body.style.overflow = ""; }; }, [ouvert]);
  const actifs = (couleur ? 1 : 0) + (tri && tri !== "vedette" ? 1 : 0);
  return (
    <div className="filtres-mobile">
      <span className="note">{compte}</span>
      <button type="button" className="filtres-mobile-bouton" onClick={() => setOuvert(true)}>
        Filtrer et trier{actifs > 0 && <span className="filtres-mobile-compte">{actifs}</span>}
      </button>
      {ouvert && createPortal(
        <div className="feuille-fond" onClick={() => setOuvert(false)}>
          <div className="feuille" role="dialog" aria-label="Filtrer et trier" onClick={(e) => e.stopPropagation()}>
            <div className="feuille-tete"><strong>Filtrer et trier</strong><button type="button" aria-label="Fermer" onClick={() => setOuvert(false)}>×</button></div>
            {[["Couleur", couleurs], ["Motif", motifs]].map(([titre, liste]) => liste.length > 0 && (
              <div key={titre}>
                <p className="libelle">{titre}</p>
                <div className="feuille-couleurs">
                  {liste.map((c) => (
                    <Link key={c.id} href={liens.couleur[c.id]} scroll={false} onClick={() => setOuvert(false)} className={couleur === c.id ? "actif" : ""}>
                      <i style={{ background: c.fond }} />{c.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
            <p className="libelle">Trier par</p>
            <div className="feuille-tris">
              {TRIS.map(([v, l]) => (
                <Link key={v} href={liens.tri[v]} scroll={false} onClick={() => setOuvert(false)} className={(tri || "vedette") === v ? "actif" : ""}>{l}</Link>
              ))}
            </div>
            <div className="feuille-pied">
              {actifs > 0 && <Link href={liens.effacer} scroll={false} onClick={() => setOuvert(false)} className="lien-souligne">Tout effacer</Link>}
              <button type="button" className="bouton bouton-plein" onClick={() => setOuvert(false)}>Voir les pièces</button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
