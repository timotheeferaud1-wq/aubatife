import Link from "next/link";

export default function PageIntrouvable() {
  return (
    <main className="page centre">
      <h1>Page introuvable</h1>
      <p className="sous-titre">Cette page n&apos;existe pas ou a été déplacée.</p>
      <Link href="/" className="bouton">Retour à l&apos;accueil</Link>
    </main>
  );
}
