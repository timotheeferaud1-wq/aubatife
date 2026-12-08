import Link from "next/link";
import { INSTAGRAM } from "@/lib/site";

// Pied de page public. Le tableau de bord, l'atelier et le studio photo restent accessibles par leur adresse
// (/admin, /atelier, /studio) mais ne sont plus affichés ici.
export default function PiedDePage() {
  return (
    <footer className="pied">
      <nav>
        <Link href="/boutique">Boutique</Link>
        <Link href="/qui-suis-je">Qui suis-je</Link>
        <Link href="/livraison-retours">Livraison et retours</Link>
        <Link href="/contact">Contact</Link>
        {INSTAGRAM && <a href={INSTAGRAM} target="_blank" rel="noreferrer">Instagram</a>}
      </nav>
      <nav className="pied-legal">
        <Link href="/cgv">Conditions générales de vente</Link>
        <Link href="/mentions-legales">Mentions légales</Link>
        <Link href="/confidentialite">Confidentialité</Link>
      </nav>
      <p>© 2026, Aubatifé · Vêtements enfant en velours côtelé, cousus main</p>
    </footer>
  );
}
