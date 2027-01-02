"use client";

import { Children, useEffect, useRef, useState } from "react";

// Les looks défilent l'un après l'autre, dans l'ordre choisi dans l'admin.
// On glisse au doigt ou avec les flèches ; le défilement s'arrête dès que la cliente touche un look.
export default function DefileLooks({ titres, duree = 6000, children }) {
  const diapos = Children.toArray(children);
  const total = diapos.length;
  const piste = useRef(null);
  const [n, setN] = useState(0);
  const [pause, setPause] = useState(false);
  const [vue, setVue] = useState(false); // on ne défile que si la section est à l'écran

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPause(true);
    const oeil = new IntersectionObserver(([e]) => setVue(e.isIntersecting), { threshold: 0.3 });
    oeil.observe(piste.current);
    return () => oeil.disconnect();
  }, []);

  function aller(k) {
    const doux = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const el = piste.current;
    el.scrollTo({ left: ((k + total) % total) * el.clientWidth, behavior: doux ? "smooth" : "auto" });
  }

  useEffect(() => {
    if (pause || !vue || total < 2) return;
    const minuterie = setTimeout(() => aller(n + 1), duree);
    return () => clearTimeout(minuterie);
  }, [n, pause, vue, total, duree]);

  const suivre = () => setN(Math.round(piste.current.scrollLeft / piste.current.clientWidth));
  const choisir = (k) => { setPause(true); aller(k); };

  return (
    <div className="looks-defile" role="group" aria-roledescription="carrousel" aria-label="Mes looks">
      <div className="looks-piste" ref={piste} onScroll={suivre} onPointerDown={() => setPause(true)} onKeyDown={() => setPause(true)}>
        {diapos.map((d, k) => (
          <div key={k} className="looks-diapo" role="group" aria-label={`${k + 1} sur ${total} : ${titres[k]}`} inert={k !== n}>{d}</div>
        ))}
      </div>
      {total > 1 && (
        <div className="looks-commandes">
          <button type="button" aria-label="Look précédent" onClick={() => choisir(n - 1)}>‹</button>
          <span>{n + 1} / {total}</span>
          <button type="button" aria-label="Look suivant" onClick={() => choisir(n + 1)}>›</button>
          <button type="button" aria-label={pause ? "Relancer le défilement" : "Mettre en pause"} onClick={() => setPause(!pause)}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={pause ? "M7 4l13 8-13 8z" : "M6 4h4v16H6zM14 4h4v16h-4z"} /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
