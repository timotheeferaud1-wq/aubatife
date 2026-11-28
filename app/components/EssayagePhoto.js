"use client";

import { useState } from "react";
import Link from "next/link";
import { prix } from "@/lib/produits";

// Essayage sur photo : on superpose la moitié haute d'une photo (le haut choisi)
// sur la moitié basse d'une autre (le bas choisi), avec un fondu à la ceinture.
export default function EssayagePhoto({ profils, produits }) {
  const [profilId, setProfilId] = useState(profils[0]?.id);
  const profil = profils.find((p) => p.id === profilId) || profils[0];
  const posesDe = (zone) => profil.poses.filter((x) => x.zone === zone).map((x) => ({ ...x, p: produits.find((pr) => pr.slug === x.slug) })).filter((x) => x.p);
  const hauts = posesDe("haut");
  const bas = posesDe("bas");
  const [choix, setChoix] = useState({ haut: null, bas: bas[0]?.slug || null });
  const [actif, setActif] = useState(null);

  if (!profil) return null;
  const poseHaut = hauts.find((x) => x.slug === choix.haut);
  const poseBas = bas.find((x) => x.slug === choix.bas);
  const c = profil.ceinture;
  const fondu = `linear-gradient(to bottom, #000 0%, #000 ${c - 2.5}%, transparent ${c + 2.5}%)`;

  const points = [
    poseHaut && { zone: "haut", x: 50, y: Math.max(8, c - 14), pose: poseHaut },
    poseBas && { zone: "bas", x: 50, y: Math.min(92, c + 20), pose: poseBas },
  ].filter(Boolean);
  const choisi = points.find((pt) => pt.zone === actif)?.pose.p;

  function changerProfil(id) {
    const suivant = profils.find((p) => p.id === id);
    setProfilId(id);
    setChoix({ haut: null, bas: suivant.poses.find((x) => x.zone === "bas")?.slug || null });
    setActif(null);
  }

  const Liste = ({ zone, poses }) => (
    <div className="ep-liste">
      <p className="slot-label">{zone === "haut" ? "Haut" : "Bas"}</p>
      <div className="ep-vignettes">
        <button type="button" className={!choix[zone] ? "actif" : ""} onClick={() => { setChoix({ ...choix, [zone]: null }); setActif(null); }}>
          <span className="ep-origine">Tenue d&apos;origine</span>
        </button>
        {poses.map((x) => (
          <button key={x.slug} type="button" className={choix[zone] === x.slug ? "actif" : ""} onClick={() => { setChoix({ ...choix, [zone]: x.slug }); setActif(null); }}>
            <img src={x.p.images[0]} alt="" />
            <span>{x.p.nomComplet}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="essayage-photo">
      {profils.length > 1 && (
        <div className="ep-profils">
          {profils.map((p) => (
            <button key={p.id} type="button" className={p.id === profil.id ? "actif" : ""} onClick={() => changerProfil(p.id)}>
              <img src={p.image} alt="" />
              <span>{p.nom}{p.age ? ` · ${p.age}` : ""}</span>
            </button>
          ))}
        </div>
      )}

      <div className="ep-grille">
        <div className="ep-photo">
          <img className="ep-calque" src={poseBas?.image || profil.image} alt={`${profil.nom} habillé avec le look choisi`} />
          <img key={poseHaut?.image || "base"} className="ep-calque ep-haut" src={poseHaut?.image || profil.image} alt="" style={{ WebkitMaskImage: fondu, maskImage: fondu }} />
          {points.map((pt) => (
            <button key={pt.zone} type="button" className={`point-look ${actif === pt.zone ? "actif" : ""}`}
              style={{ left: `${pt.x}%`, top: `${pt.y}%` }} onClick={() => setActif(actif === pt.zone ? null : pt.zone)}
              aria-label={`Voir ${pt.pose.p.nomComplet}`}><span /></button>
          ))}
          {choisi && (
            <div className="bulle-produit" role="dialog" aria-label={choisi.nomComplet}>
              <button className="bulle-fermer" onClick={() => setActif(null)} aria-label="Fermer">×</button>
              <img src={choisi.images[0]} alt="" />
              <div>
                <p className="bulle-nom">{choisi.nomComplet}</p>
                <p className="bulle-prix">{prix(choisi.prix)}</p>
                <Link href={`/boutique/${choisi.slug}`} className="bouton bouton-plein bouton-petit">Commander</Link>
              </div>
            </div>
          )}
        </div>

        <div className="ep-choix">
          <p className="libelle"><strong>Habille {profil.nom}</strong></p>
          {hauts.length > 0 && <Liste zone="haut" poses={hauts} />}
          {bas.length > 0 && <Liste zone="bas" poses={bas} />}
          <p className="note">D&apos;autres pièces arrivent bientôt en photo. En attendant, toutes sont disponibles sur le mannequin illustré.</p>
        </div>
      </div>
    </div>
  );
}
