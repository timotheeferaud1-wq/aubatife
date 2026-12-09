"use client";

import { useEffect, useState } from "react";
import { basculerFavori, estFavori } from "@/lib/favoris";

// Le cœur des favoris : sur les cartes (en haut à droite de la photo) ou sur la fiche produit (avec un texte)
export default function BoutonFavori({ slug, nom, avecTexte = false }) {
  const [actif, setActif] = useState(false);
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    const maj = () => setActif(estFavori(slug));
    maj();
    window.addEventListener("favoris-maj", maj);
    window.addEventListener("storage", maj);
    return () => { window.removeEventListener("favoris-maj", maj); window.removeEventListener("storage", maj); };
  }, [slug]);

  const cliquer = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const nouveau = basculerFavori(slug);
    setActif(nouveau);
    if (nouveau) setPulse((n) => n + 1);
  };

  return (
    <button type="button" onClick={cliquer} aria-pressed={actif}
      aria-label={actif ? `Retirer ${nom} des favoris` : `Ajouter ${nom} aux favoris`}
      className={`favori ${avecTexte ? "favori-texte" : "favori-carte"} ${actif ? "actif" : ""}`}>
      <svg key={pulse} className={pulse ? "favori-coeur pulse" : "favori-coeur"} viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M12 20.3s-7.6-4.6-9.3-9.5C1.6 7.6 3.7 4.3 7 4.3c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.3 0 5.4 3.3 4.3 6.5-1.7 4.9-9.3 9.5-9.3 9.5Z" />
      </svg>
      {avecTexte && <span>{actif ? "Dans tes favoris" : "Ajouter aux favoris"}</span>}
    </button>
  );
}
