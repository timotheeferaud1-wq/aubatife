"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import PhotoLook from "./PhotoLook";
import PrendreTout from "./PrendreTout";

// Accueil : tous les looks de l'admin qui défilent, avec la photo des trois tenues en ouverture.
export default function DefileLooks({ looks, produits }) {
  const rail = useRef(null);
  const avancer = (sens) => rail.current?.scrollBy({ left: sens * rail.current.clientWidth * 0.8, behavior: "smooth" });
  const piecesDe = (look) => look.points.map((pt) => produits.find((p) => p.slug === pt.slug)).filter(Boolean);

  return (
    <section className="section defile-looks" aria-label="Mes looks">
      <div className="section-entete">
        <h2>Mes looks</h2>
        <div className="defile-actions">
          <Link href="/lookbook" className="lien-souligne">Tout voir</Link>
          <button type="button" onClick={() => avancer(-1)} aria-label="Looks précédents">‹</button>
          <button type="button" onClick={() => avancer(1)} aria-label="Looks suivants">›</button>
        </div>
      </div>
      <ul className="defile-rail" ref={rail} tabIndex={0} aria-label="Looks à faire défiler">
        <li className="defile-ouverture">
          <Link href="/lookbook">
            <Image src="/ambiance/accueil-tenues.jpg" alt="Trois tenues Aubatifé accrochées au mur" width={1600} height={1200} sizes="(max-width: 900px) 90vw, 560px" />
          </Link>
          <strong>Mes idées de tenues</strong>
          <span className="note">Fais défiler, puis touche un vêtement pour le voir.</span>
        </li>
        {looks.map((l) => {
          const pieces = piecesDe(l);
          return (
            <li key={l.id}>
              <PhotoLook look={l} produits={produits} compact />
              <strong>{l.titre}</strong>
              {pieces.length > 0 && <PrendreTout pieces={pieces} titre={l.titre} className="bouton-clair" />}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
