"use client";

import { nuance } from "@/lib/looks";

const PEAU = "#f1dcc8";
const PEAU_OMBRE = "#e4c7ad";
const BASIQUE = "#f7f2ea";

// Motif côtelé posé par-dessus chaque vêtement en velours
const Cotes = ({ id, couleur }) => (
  <pattern id={id} width="5" height="10" patternUnits="userSpaceOnUse">
    <rect width="5" height="10" fill={couleur} />
    <rect width="1.6" height="10" fill={nuance(couleur, -0.16)} />
  </pattern>
);

function Bas({ p }) {
  if (!p) return null;
  const c = p.couleurHex;
  if (p.categorie === "bloomers") {
    const collant = nuance(c, -0.28);
    return (
      <g>
        <rect x="110" y="300" width="38" height="150" rx="17" fill={collant} />
        <rect x="152" y="300" width="38" height="150" rx="17" fill={collant} />
        <path d="M96 252 Q150 240 204 252 Q228 300 198 326 Q176 336 154 322 L150 316 L146 322 Q124 336 102 326 Q72 300 96 252 Z" fill="url(#cotes-bas)" />
        <path d="M100 258 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 8 0" fill="none" stroke={nuance(c, -0.25)} strokeWidth="1.4" />
        <path d="M108 322 q5 4 10 0 q5 4 10 0 q5 4 10 0 M162 322 q5 4 10 0 q5 4 10 0 q5 4 10 0" fill="none" stroke={nuance(c, -0.25)} strokeWidth="1.4" />
      </g>
    );
  }
  return (
    <g>
      <path d="M96 252 Q150 240 204 252 L210 310 Q212 390 196 432 L158 432 L150 300 L142 432 L104 432 Q88 390 90 310 Z" fill="url(#cotes-bas)" />
      <path d="M100 258 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 12 0 q6 5 8 0" fill="none" stroke={nuance(c, -0.25)} strokeWidth="1.4" />
      <rect x="102" y="426" width="44" height="18" rx="5" fill={nuance(c, -0.08)} />
      <rect x="154" y="426" width="44" height="18" rx="5" fill={nuance(c, -0.08)} />
      <line x1="104" y1="432" x2="144" y2="432" stroke={nuance(c, -0.25)} strokeWidth="1" />
      <line x1="156" y1="432" x2="196" y2="432" stroke={nuance(c, -0.25)} strokeWidth="1" />
    </g>
  );
}

function Haut({ p }) {
  const c = p ? p.couleurHex : BASIQUE;
  const remplissage = p ? "url(#cotes-haut)" : BASIQUE;
  return (
    <g>
      {/* Manches */}
      <path d="M104 150 L66 256 L94 266 L124 180 Z" fill={remplissage} />
      <path d="M196 150 L234 256 L206 266 L176 180 Z" fill={remplissage} />
      <rect x="62" y="250" width="34" height="14" rx="6" transform="rotate(18 79 257)" fill={nuance(c, -0.1)} />
      <rect x="204" y="250" width="34" height="14" rx="6" transform="rotate(-18 221 257)" fill={nuance(c, -0.1)} />
      {/* Corps */}
      <path d="M100 150 Q150 136 200 150 L214 276 Q150 290 86 276 Z" fill={remplissage} />
      {p && <path d="M98 196 Q150 206 202 196" fill="none" stroke={nuance(c, -0.2)} strokeWidth="1.3" strokeDasharray="3 3" />}
      {/* Col à volant pour la collerette, col rond sinon */}
      {p ? (
        <path d="M122 146 q5 9 10 0 q5 9 10 0 q4 9 8 0 q4 9 8 0 q5 9 10 0 q5 9 10 0" fill={nuance(c, 0.08)} stroke={nuance(c, -0.22)} strokeWidth="1.3" />
      ) : (
        <path d="M128 146 Q150 160 172 146" fill="none" stroke="#e2d8ca" strokeWidth="3" />
      )}
    </g>
  );
}

function Accessoire({ p }) {
  if (!p) return null;
  return (
    <g>
      <path d="M116 140 Q150 168 184 140 L176 176 Q150 204 124 176 Z" fill="url(#tachete)" stroke={nuance(p.couleurHex, -0.2)} strokeWidth="1" />
      <path d="M170 168 L186 196 L174 200 Z" fill="url(#tachete)" />
    </g>
  );
}

export const POINTS = {
  haut: { x: 132, y: 222 },
  bas: { bloomers: { x: 168, y: 290 }, autre: { x: 122, y: 360 } },
  accessoire: { x: 164, y: 176 },
};

export default function MannequinLook({ look, actif, onPoint }) {
  const { haut, bas, accessoire } = look;
  const pointBas = bas?.categorie === "bloomers" ? POINTS.bas.bloomers : POINTS.bas.autre;
  const points = [
    haut && { slot: "haut", ...POINTS.haut, p: haut },
    bas && { slot: "bas", ...pointBas, p: bas },
    accessoire && { slot: "accessoire", ...POINTS.accessoire, p: accessoire },
  ].filter(Boolean);

  return (
    <div className="mannequin-look">
      <svg viewBox="0 0 300 500" role="img" aria-label="Mannequin portant le look">
        <defs>
          {bas && <Cotes id="cotes-bas" couleur={bas.couleurHex} />}
          {haut && <Cotes id="cotes-haut" couleur={haut.couleurHex} />}
          <pattern id="tachete" width="18" height="16" patternUnits="userSpaceOnUse">
            <rect width="18" height="16" fill={accessoire?.couleurHex || "#7d746c"} />
            <ellipse cx="5" cy="5" rx="3.2" ry="2.4" fill="#2b2a2e" />
            <ellipse cx="13" cy="12" rx="2.8" ry="2.2" fill="#3c5a78" />
          </pattern>
        </defs>

        {/* Jambes (cachées par le pantalon) */}
        {(!bas || bas.categorie !== "bloomers") && (
          <g fill={PEAU}>
            <rect x="110" y="300" width="38" height="150" rx="17" />
            <rect x="152" y="300" width="38" height="150" rx="17" />
          </g>
        )}
        <Bas p={bas} />
        {/* Chaussures */}
        <g fill="#8a5a3b">
          <path d="M104 444 h44 v14 q0 10 -10 10 h-40 q-10 0 -8 -10 z" />
          <path d="M152 444 h44 v14 q2 10 -8 10 h-40 q-10 0 -10 -10 z" transform="translate(0 0)" />
        </g>
        <g fill="#f3e6d6"><rect x="96" y="464" width="54" height="4" rx="2" /><rect x="150" y="464" width="54" height="4" rx="2" /></g>

        {/* Mains */}
        <circle cx="80" cy="272" r="11" fill={PEAU} />
        <circle cx="220" cy="272" r="11" fill={PEAU} />
        <Haut p={haut} />
        {/* Cou et tête */}
        <rect x="140" y="128" width="20" height="18" rx="7" fill={PEAU_OMBRE} />
        <Accessoire p={accessoire} />
        <circle cx="150" cy="88" r="46" fill={PEAU} />
        <path d="M106 80 Q110 38 150 38 Q192 38 195 82 Q186 62 162 58 Q170 70 160 72 Q148 56 128 62 Q112 68 106 80 Z" fill="#8a5a3b" />
        <circle cx="134" cy="94" r="3.6" fill="#2e2621" />
        <circle cx="166" cy="94" r="3.6" fill="#2e2621" />
        <circle cx="124" cy="108" r="7" fill="#f2b8a6" opacity="0.6" />
        <circle cx="176" cy="108" r="7" fill="#f2b8a6" opacity="0.6" />
        <path d="M141 110 Q150 118 159 110" fill="none" stroke="#2e2621" strokeWidth="2.4" strokeLinecap="round" />
      </svg>

      {points.map((pt) => (
        <button key={pt.slot} type="button" className={`point-look ${actif === pt.slot ? "actif" : ""}`}
          style={{ left: `${(pt.x / 300) * 100}%`, top: `${(pt.y / 500) * 100}%` }}
          onClick={() => onPoint(actif === pt.slot ? null : pt.slot)} aria-label={`Voir ${pt.p.nomComplet}`}>
          <span />
        </button>
      ))}
    </div>
  );
}
