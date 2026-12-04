// Logo Ohbatifé : accent en forme d'aiguille et surpiqûre en dessous.
export default function Logo({ taille = "" }) {
  return (
    <span className={`logo-marque ${taille}`} aria-label="Ohbatifé" role="img">
      <span aria-hidden="true">Ohbatif<span className="logo-e">e<i /></span></span>
    </span>
  );
}
