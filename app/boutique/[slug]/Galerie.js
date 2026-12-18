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
            <button key={src} onClick={() => setI(k)} className={k === i ? "actif" : ""} >
              <img src={src} alt={`${nom}, photo ${k + 1}`} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
