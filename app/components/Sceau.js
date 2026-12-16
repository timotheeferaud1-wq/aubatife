// Sceau Aubatifé : ABTF sous une étoile, et les prénoms des quatre garçons tout autour.
// Sans les prénoms (prenoms={false}) pour les petites tailles, où ils ne se liraient plus.
const CHEMIN = "M43,150 a107,107 0 1,1 214,0 a107,107 0 1,1 -214,0 a107,107 0 1,1 214,0 a107,107 0 1,1 -214,0";
const ETOILES = ["M225.7,67.8 L226.9,73.1 L232.2,74.3 L226.9,75.6 L225.7,80.8 L224.4,75.6 L219.2,74.3 L224.4,73.1Z", "M225.7,219.2 L226.9,224.4 L232.2,225.7 L226.9,226.9 L225.7,232.2 L224.4,226.9 L219.2,225.7 L224.4,224.4Z", "M74.3,219.2 L75.6,224.4 L80.8,225.7 L75.6,226.9 L74.3,232.2 L73.1,226.9 L67.8,225.7 L73.1,224.4Z", "M74.3,67.8 L75.6,73.1 L80.8,74.3 L75.6,75.6 L74.3,80.8 L73.1,75.6 L67.8,74.3 L73.1,73.1Z"];
const NOMS = [["AUGUSTIN", 168.1], ["BAPTISTE", 336.2], ["TIMOTHÉE", 504.2], ["FÉLIX", 672.3]];
const ETOILE = "M150.0,99.0 L153.1,107.8 L162.4,108.0 L154.9,113.6 L157.6,122.5 L150.0,117.2 L142.4,122.5 L145.1,113.6 L137.6,108.0 L146.9,107.8Z";

export default function Sceau({ prenoms = true, id = "sceau", className = "", titre = "Aubatifé, Augustin, Baptiste, Timothée et Félix" }) {
  return (
    <svg viewBox="0 0 300 300" className={`sceau ${className}`} role="img" aria-label={titre} xmlns="http://www.w3.org/2000/svg">
      <circle cx="150" cy="150" r="128" fill="none" stroke="currentColor" strokeWidth={prenoms ? 1.6 : 6} />
      <circle cx="150" cy="150" r="88" fill="none" stroke="currentColor" strokeWidth={prenoms ? 1 : 4} />
      {prenoms && (
        <>
          <defs><path id={id} d={CHEMIN} /></defs>
          {NOMS.map(([nom, depart]) => (
            <text key={nom} className="sceau-texte" fontSize="19" letterSpacing="4.2" fill="currentColor" dominantBaseline="central">
              <textPath href={`#${id}`} startOffset={depart} textAnchor="middle">{nom}</textPath>
            </text>
          ))}
          {ETOILES.map((e) => <path key={e} d={e} fill="currentColor" />)}
        </>
      )}
      <path d={ETOILE} fill="currentColor" />
      <text x="150" y="172" textAnchor="middle" className="sceau-texte" fontSize="52" letterSpacing="4" fill="currentColor">ABTF</text>
    </svg>
  );
}
