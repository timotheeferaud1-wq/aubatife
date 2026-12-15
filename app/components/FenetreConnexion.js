"use client";

import { useEffect } from "react";
import { Connexion } from "@/app/compte/EspaceClient";

// Fenêtre de connexion ouverte depuis l'icône profil (ou le menu) sans quitter la page
export default function FenetreConnexion({ onFermer, onConnecte }) {
  useEffect(() => {
    const echap = (e) => { if (e.key === "Escape") onFermer(); };
    document.addEventListener("keydown", echap);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", echap); document.body.style.overflow = ""; };
  }, [onFermer]);

  return (
    <div className="commande-voile" onClick={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <div className="commande-fenetre fenetre-connexion" role="dialog" aria-modal="true" aria-labelledby="fenetre-titre">
        <button className="commande-fermer" onClick={onFermer} aria-label="Fermer">×</button>
        <Connexion enFenetre onConnecte={onConnecte} />
      </div>
    </div>
  );
}
