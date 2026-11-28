"use client";

import { geometrie, LARGEUR, HAUTEUR } from "@/lib/mannequin";

const PEAU = "#ead9c6";
const CONTOUR = "#d6c1a9";

function styleZone(zone, reglage = {}) {
  const { echelle = 1, x = 0, y = 0 } = reglage;
  return {
    left: `${(zone.x / LARGEUR) * 100}%`,
    top: `${(zone.y / HAUTEUR) * 100}%`,
    width: `${(zone.l / LARGEUR) * 100}%`,
    height: `${(zone.h / HAUTEUR) * 100}%`,
    transform: `translate(${x}%, ${y}%) scale(${echelle})`,
  };
}

export default function Mannequin({ age, haut, bas }) {
  const g = geometrie(age);
  const { cx } = g;
  const epauleY = g.busteHaut + 14;
  const brasL = g.lB * 0.24;

  return (
    <div className="mannequin" style={{ aspectRatio: `${LARGEUR} / ${HAUTEUR}` }}>
      <svg viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} aria-hidden="true">
        <g fill={PEAU} stroke={CONTOUR} strokeWidth="1.5">
          {/* Bras */}
          <rect x={cx - g.lB / 2 - brasL + 6} y={epauleY - 6} width={brasL} height={g.bras} rx={brasL / 2}
            transform={`rotate(14 ${cx - g.lB / 2 + 6} ${epauleY})`} />
          <rect x={cx + g.lB / 2 - 6} y={epauleY - 6} width={brasL} height={g.bras} rx={brasL / 2}
            transform={`rotate(-14 ${cx + g.lB / 2 - 6} ${epauleY})`} />
          {/* Jambes */}
          <rect x={cx - g.jambeLarg - 3} y={g.busteBas - 20} width={g.jambeLarg} height={g.jambesBas - g.busteBas + 20} rx={g.jambeLarg / 2} />
          <rect x={cx + 3} y={g.busteBas - 20} width={g.jambeLarg} height={g.jambesBas - g.busteBas + 20} rx={g.jambeLarg / 2} />
          {/* Pieds */}
          <ellipse cx={cx - g.jambeLarg / 2 - 7} cy={g.jambesBas + 2} rx={g.jambeLarg * 0.62} ry="9" />
          <ellipse cx={cx + g.jambeLarg / 2 + 7} cy={g.jambesBas + 2} rx={g.jambeLarg * 0.62} ry="9" />
          {/* Buste */}
          <rect x={cx - g.lB / 2} y={g.busteHaut} width={g.lB} height={g.hB + 8} rx={g.lB * 0.3} />
          {/* Cou */}
          <rect x={cx - 11} y={g.teteCy + g.rTete - 12} width="22" height="22" rx="8" stroke="none" />
        </g>
      </svg>

      {bas && <img className="mannequin-piece" src={bas.image_url} alt={bas.nom} style={styleZone(g.zoneBas, bas.reglage)} />}
      {haut && <img className="mannequin-piece" src={haut.image_url} alt={haut.nom} style={styleZone(g.zoneHaut, haut.reglage)} />}

      {/* La tête passe devant le col */}
      <svg viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`} aria-hidden="true">
        <circle cx={cx} cy={g.teteCy} r={g.rTete} fill={PEAU} stroke={CONTOUR} strokeWidth="1.5" />
      </svg>
    </div>
  );
}
