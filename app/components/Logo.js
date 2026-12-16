import Sceau from "./Sceau";

// Logo Aubatifé : le sceau ABTF (sans les prénoms, trop petits ici) puis le nom en capitales espacées.
export default function Logo({ taille = "" }) {
  return (
    <span className={`logo-marque ${taille}`} aria-label="Aubatifé" role="img">
      <Sceau prenoms={false} className="logo-sceau" titre="" />
      <span aria-hidden="true">AUBATIFÉ</span>
    </span>
  );
}
