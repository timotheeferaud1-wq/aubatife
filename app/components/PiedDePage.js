import Link from "next/link";
import Sceau from "./Sceau";

export default function PiedDePage() {
  return (
    <footer className="pied">
      <Sceau id="sceau-pied" className="pied-sceau" />
      <nav>
        <Link href="/boutique">Boutique</Link>
        <Link href="/qui-suis-je">Qui suis-je</Link>
        <Link href="/contact">Contact</Link>
        <Link href="/cgv">Conditions générales de vente</Link>
        <Link href="/mentions-legales">Mentions légales</Link>
        <a href="https://www.instagram.com/" target="_blank" rel="noreferrer">Instagram</a>
      </nav>
      <p>© 2026, Aubatifé</p>
    </footer>
  );
}
