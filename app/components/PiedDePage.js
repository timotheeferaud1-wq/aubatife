import Link from "next/link";

export default function PiedDePage() {
  return (
    <footer className="pied">
      <nav>
        <Link href="/boutique">Boutique</Link>
        <Link href="/qui-suis-je">Qui suis-je</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/cgv">Conditions générales de vente</Link>
        <Link href="/studio">Studio photo</Link>
        <Link href="/atelier">Atelier</Link>
        <Link href="/admin">Tableau de bord</Link>
        <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram</a>
      </nav>
      <p>© 2026, Ohbatifé</p>
    </footer>
  );
}
