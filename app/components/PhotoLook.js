"use client";

import { useState } from "react";
import Link from "next/link";
import { prix } from "@/lib/produits";
import EtiquetteProduit from "./EtiquetteProduit";
import PrendreTout from "./PrendreTout";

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
        {choisi && <EtiquetteProduit produit={choisi.p} x={choisi.x} y={choisi.y} />}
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
          <PrendreTout pieces={points.map((pt) => pt.p)} titre={look.titre} />
        </figcaption>
      )}
    </figure>
  );
}
