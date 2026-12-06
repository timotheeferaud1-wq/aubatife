// Logo Aubatifé : le nom en capitales espacées, dans la police du logo (Cormorant Garamond).
export default function Logo({ taille = "" }) {
  return (
    <span className={`logo-marque ${taille}`} aria-label="Aubatifé" role="img">
      <span aria-hidden="true">AUBATIFÉ</span>
    </span>
  );
}
