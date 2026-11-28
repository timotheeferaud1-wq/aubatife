"use client";

import { useState } from "react";

export default function Galerie({ images, nom }) {
  const [i, setI] = useState(0);
  return (
    <div className="galerie">
      <div className="galerie-principale">
        <img src={images[i]} alt={nom} />
      </div>
      {images.length > 1 && (
        <div className="galerie-vignettes">
          {images.map((src, k) => (
            <button key={src} onClick={() => setI(k)} className={k === i ? "actif" : ""} aria-label={`Photo ${k + 1}`}>
              <img src={src} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
