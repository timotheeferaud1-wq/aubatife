import Link from "next/link";
import NewsletterForm from "./NewsletterForm";

const Trait = ({ children }) => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

export default function PiedDePage() {
  return (
    <div role="contentinfo" data-nosnippet="" className="pied">
      <ul className="pied-reassurance">
        <li>
          <Trait><circle cx="6" cy="7" r="2.5" /><circle cx="6" cy="17" r="2.5" /><path d="M8.2 8.3 20 16M8.2 15.7 20 8" /></Trait>
          <strong>Cousu à la main</strong><span>Dans l&apos;atelier Aubatifé</span>
        </li>
        <li>
          <Trait><path d="M3 6h11v11H3zM14 10h4l3 3.5V17h-7z" /><circle cx="7.5" cy="18" r="1.8" /><circle cx="17.5" cy="18" r="1.8" /></Trait>
          <strong>Livraison 3,99 €</strong><span>En France, par commande</span>
        </li>
        <li>
          <Trait><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Trait>
          <strong>Paiement sécurisé</strong><span>Retour sous 14 jours</span>
        </li>
        <li>
          <Trait><path d="M12 4a8 8 0 1 1-4 14.900L4 20l1.100-4A8 8 0 0 1 12 4Z" /></Trait>
          <strong>Un contact direct</strong><Link href="/contact" className="lien-souligne">Écris à la créatrice</Link>
        </li>
      </ul>
      <div className="pied-bas">
        <div className="pied-lettre">
          <h2>La lettre de l&apos;atelier</h2>
          <p>Les nouvelles couleurs, les ventes privées et les coulisses, une fois par mois.</p>
          <NewsletterForm />
        </div>
        <nav aria-label="Pied de page">
          <Link href="/boutique">Boutique</Link>
          <Link href="/lookbook">Idées d&apos;associations</Link>
          <Link href="/qui-suis-je">Qui suis-je</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/cgv">Conditions générales de vente</Link>
          <Link href="/mentions-legales">Mentions légales</Link>
          <a href="https://www.instagram.com/aubatifeofficiel" target="_blank" rel="noreferrer">Instagram</a>
        </nav>
      </div>
      <p className="pied-mention">© {new Date().getFullYear()}, Aubatifé</p>
    </div>
  );
}
