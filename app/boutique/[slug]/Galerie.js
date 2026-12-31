"use client";

import { useRef, useState } from "react";
import Image from "next/image";

// Ordinateur : grande photo + vignettes. Téléphone : photos qui défilent au doigt, avec des points.
// detoure : photo sur fond transparent, montrée en premier quand elle existe.
export default function Galerie({ images: photos, detoure, nom }) {
  const images = detoure ? [detoure, ...photos] : photos;
  const [i, setI] = useState(0);
  const [vue, setVue] = useState(0);
  const defile = useRef(null);

  const suivre = () => {
    const el = defile.current;
    if (!el) return;
    const k = Math.round(el.scrollLeft / (el.firstChild?.offsetWidth || el.clientWidth));
    if (k !== vue) setVue(Math.max(0, Math.min(images.length - 1, k)));
  };
  const aller = (k) => {
    const el = defile.current;
    const cible = el?.children[k];
    if (cible) el.scrollTo({ left: cible.offsetLeft - el.offsetLeft, behavior: "smooth" });
  };

  return (
    <div className="galerie">
      <div className={`galerie-principale ${images[i] === detoure ? "detouree" : ""}`}>
        <Image src={images[i]} alt={nom} width={1050} height={1400} sizes="50vw" loading="eager" />
      </div>
      {images.length > 1 && (
        <div className="galerie-vignettes">
          {images.map((src, k) => (
            <button key={src} onClick={() => setI(k)} className={k === i ? "actif" : ""} aria-label={`Photo ${k + 1}`}>
              <Image src={src} alt={`${nom}, photo ${k + 1}`} width={160} height={200} sizes="100px" />
            </button>
          ))}
        </div>
      )}

      <div className="galerie-mobile">
        <div className="galerie-defile" ref={defile} onScroll={suivre}>
          {images.map((src, k) => (
            <Image key={src} src={src} className={src === detoure ? "detouree" : ""} alt={k ? `${nom}, photo ${k + 1}` : nom} width={1050} height={1400} sizes="100vw" loading={k === 0 ? "eager" : "lazy"} />
          ))}
        </div>
        {images.length > 1 && (
          <div className="galerie-points" role="tablist" aria-label="Photos">
            {images.map((src, k) => (
              <button key={src} type="button" role="tab" aria-selected={k === vue} aria-label={`Photo ${k + 1}`}
                className={k === vue ? "actif" : ""} onClick={() => aller(k)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
