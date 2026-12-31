"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

// Photos qui se succèdent en fondu toutes les 5 secondes, avec pause et choix de la photo.
export default function Diaporama({ photos, duree = 5000 }) {
  const [n, setN] = useState(0);
  const [pause, setPause] = useState(false);
  const [pretes, setPretes] = useState(false); // les photos suivantes se chargent après la première

  useEffect(() => {
    setPretes(true);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPause(true);
  }, []);
  useEffect(() => {
    if (pause) return;
    const minuterie = setTimeout(() => setN((x) => (x + 1) % photos.length), duree);
    return () => clearTimeout(minuterie);
  }, [n, pause, photos.length, duree]);

  return (
    <div className="diaporama" role="group" aria-label="Photos de la tenue portée">
      {photos.map(([src, alt], k) => (k === 0 || pretes) && (
        <Image key={src} src={src} alt={alt} width={1200} height={1440} sizes="(max-width: 900px) 100vw, 45vw" quality={85}
          priority={k === 0} loading={k === 0 ? undefined : "eager"} className={k === n ? "visible" : ""} aria-hidden={k !== n} />
      ))}
      <div className="diaporama-commandes">
        {photos.map(([src], k) => (
          <button key={src} type="button" className={k === n ? "point actif" : "point"} aria-label={`Photo ${k + 1}`} aria-current={k === n} onClick={() => { setN(k); setPause(true); }}><i /></button>
        ))}
        <button type="button" className="pause" aria-label={pause ? "Relancer le défilement" : "Mettre en pause"} onClick={() => setPause(!pause)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={pause ? "M7 4l13 8-13 8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} /></svg>
        </button>
      </div>
    </div>
  );
}
