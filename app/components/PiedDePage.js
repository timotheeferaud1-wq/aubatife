import Link from "next/link";

export default function PiedDePage() {
  return (
    <div role="contentinfo" data-nosnippet="" className="pied">
      <nav>
        <Link href="/boutique">Boutique</Link>
        <Link href="/qui-suis-je">Qui suis-je</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/cgv">Conditions générales de vente</Link>
        <Link href="/mentions-legales">Mentions légales</Link>
        <a href="https://www.instagram.com/aubatifeofficiel" target="_blank" rel="noreferrer">Instagram</a>
      </nav>
      <p>© 2026, Aubatifé</p>
    </div>
  );
}
