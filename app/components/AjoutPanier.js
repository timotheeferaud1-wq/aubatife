"use client";

import { useState } from "react";
import Link from "next/link";
import { ajouterAuPanier } from "@/lib/panier";

export default function AjoutPanier({ slug, tailles }) {
  const [taille, setTaille] = useState(tailles[0]);
  const [ajoute, setAjoute] = useState(false);

  return (
    <div className="ajout-panier">
      <div className="tailles">
        {tailles.map((t) => (
          <button key={t} type="button" className={t === taille ? "actif" : ""} onClick={() => { setTaille(t); setAjoute(false); }}>
            {t}
          </button>
        ))}
      </div>
      <div className="actions">
        <button className="bouton" onClick={() => { ajouterAuPanier(slug, taille); setAjoute(true); }}>
          Ajouter au panier
        </button>
        <Link href="/essayage" className="bouton bouton-clair">Essayer sur le mannequin</Link>
      </div>
      {ajoute && <p className="message-etat">Ajouté ! <Link href="/panier" className="lien-souligne">Voir le panier</Link></p>}
    </div>
  );
}
