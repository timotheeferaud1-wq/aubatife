// En-tête des fenêtres (commande, connexion) : ← retour, titre et × sur une seule ligne
export default function EnteteFenetre({ id, titre, onRetour, onFermer }) {
  return (
    <div className="fenetre-entete">
      {onRetour
        ? <button type="button" className="fenetre-icone" onClick={onRetour} aria-label="Retour">←</button>
        : <span className="fenetre-icone-vide" aria-hidden="true" />}
      <h2 id={id}>{titre}</h2>
      {onFermer
        ? <button type="button" className="fenetre-icone" onClick={onFermer} aria-label="Fermer">×</button>
        : <span className="fenetre-icone-vide" aria-hidden="true" />}
    </div>
  );
}
