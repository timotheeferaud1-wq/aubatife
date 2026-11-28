"use client";

import { useState } from "react";
import Link from "next/link";
import { prix } from "@/lib/produits";

// Photo de look avec des points : on touche un vêtement, sa fiche s'ouvre, puis on va sur le produit.
export default function PhotoLook({ look, produits, compact = false }) {
  const [actif, setActif] = useState(null);
  const points = look.points
    .map((pt) => ({ ...pt, p: produits.find((x) => x.slug === pt.slug) }))
    .filter((pt) => pt.p);
  const choisi = points.find((pt) => pt.slug === actif);

  return (
    <figure className={`photo-look ${compact ? "compact" : ""}`}>
      <div className="photo-look-cadre">
        <img src={look.image} alt={look.titre} loading="lazy" onClick={() => setActif(null)} />
        {points.map((pt) => (
          <button key={pt.slug} type="button" className={`point-look ${actif === pt.slug ? "actif" : ""}`}
            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
            onClick={() => setActif(actif === pt.slug ? null : pt.slug)} aria-label={`Voir ${pt.p.nomComplet}`}>
            <span />
          </button>
        ))}
        {choisi && (
          <div className="bulle-produit" role="dialog" aria-label={choisi.p.nomComplet}>
            <button className="bulle-fermer" onClick={() => setActif(null)} aria-label="Fermer">×</button>
            <img src={choisi.p.images[0]} alt="" />
            <div>
              <p className="bulle-nom">{choisi.p.nomComplet}</p>
              <p className="note">{choisi.p.accroche}</p>
              <p className="bulle-prix">{prix(choisi.p.prix)}</p>
              <Link href={`/boutique/${choisi.p.slug}`} className="bouton bouton-plein bouton-petit">Commander</Link>
            </div>
          </div>
        )}
        {!choisi && points.length > 0 && <span className="photo-look-indice">Touchez un point ●</span>}
      </div>
      {!compact && (
        <figcaption>
          <strong>{look.titre}</strong>
          {look.description && <span className="note">{look.description}</span>}
          <span className="photo-look-pieces">
            {points.map((pt) => (
              <Link key={pt.slug} href={`/boutique/${pt.slug}`} className="lien-souligne">{pt.p.nomComplet} · {prix(pt.p.prix)}</Link>
            ))}
          </span>
        </figcaption>
      )}
    </figure>
  );
}
