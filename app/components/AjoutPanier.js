"use client";

import { useState } from "react";
import Link from "next/link";
import { ajouterAuPanier } from "@/lib/panier";

export default function AjoutPanier({ slug, tailles }) {
  const unique = tailles.length === 1;
  const [taille, setTaille] = useState(unique ? tailles[0] : null);
  const [quantite, setQuantite] = useState(1);
  const [etat, setEtat] = useState("");

  function ajouter() {
    if (!taille) return setEtat("choisir");
    ajouterAuPanier(slug, taille, quantite);
    setEtat("ajoute");
  }

  return (
    <div className="ajout-panier">
      {!unique && (
        <div className="fiche-bloc">
          <p className="libelle">Taille {taille && <strong>: {taille}</strong>}</p>
          <div className="tailles">
            {tailles.map((t) => (
              <button key={t} type="button" className={t === taille ? "actif" : ""} onClick={() => { setTaille(t); setEtat(""); }}>
                {t}
              </button>
            ))}
          </div>
          {etat === "choisir" && <p className="ess-erreur">Choisis une taille.</p>}
        </div>
      )}
      <div className="ligne-achat">
        <div className="quantite">
          <button type="button" onClick={() => setQuantite(Math.max(1, quantite - 1))} aria-label="Moins">−</button>
          <span>{quantite}</span>
          <button type="button" onClick={() => setQuantite(quantite + 1)} aria-label="Plus">+</button>
        </div>
        <button className="bouton bouton-plein" onClick={ajouter}>Ajouter au panier</button>
      </div>
      {etat === "ajoute" && (
        <p className="message-etat">Ajouté au panier. <Link href="/panier" className="lien-souligne">Voir le panier</Link></p>
      )}
    </div>
  );
}
