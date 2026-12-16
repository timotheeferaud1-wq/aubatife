import Link from "next/link";
import Sceau from "@/app/components/Sceau";

export const metadata = {
  title: "Qui suis-je : l'atelier derrière Aubatifé",
  description: "Une maman de quatre garçons, une machine à coudre et des velours choisis : l'histoire d'Aubatifé, vêtements d'enfants cousus main à la commande en France.",
  alternates: { canonical: "/qui-suis-je" },
};

export default function QuiSuisJe() {
  return (
    <main className="page">
      <section className="qsj-banniere entree" aria-label="Aubatifé">
        <img src="/ambiance/portraits-trait-clair.png" alt="Les portraits d'Augustin, Baptiste, Timothée et Félix" />
        <p className="qsj-banniere-nom" aria-hidden="true">AUBATIFÉ</p>
      </section>
      <section className="qsj entree">
        <div className="qsj-photo qsj-photo-large"><img src="/ambiance/portraits-garcons.jpg" alt="Les portraits d'Augustin, Baptiste, Timothée et Félix" /></div>
        <div className="qsj-texte">
          <p className="surtitre">Qui suis-je</p>
          <h1>Derrière Aubatifé</h1>
          <p>
            Bonjour et bienvenue ! Je suis maman de quatre garçons : Augustin, Baptiste,
            Timothée et Félix. Aubatifé, c&apos;est eux : <strong>Au</strong> comme Augustin,
            <strong> Ba</strong> comme Baptiste, <strong>Ti</strong> comme Timothée
            et <strong>Fé</strong> comme Félix.
          </p>
          <p>
            En les habillant, jour après jour, je rêvais de tenues idéales. Mon goût
            s&apos;est affirmé avec eux, en les regardant grandir et en les imaginant
            dans des vêtements doux, simples et faits pour durer.
          </p>
          <p>
            Tout a commencé avec une machine à coudre, quelques coupons de tissu
            et l&apos;envie d&apos;habiller les petits autrement : avec des matières
            choisies avec soin, des couleurs tendres et des coupes qui laissent
            bouger.
          </p>
          <p>
            Aujourd&apos;hui, chaque pièce est imaginée, coupée et cousue dans mon
            atelier, en petites séries ou à la commande. Pas de stock qui dort,
            pas de gaspillage : juste le temps qu&apos;il faut pour bien faire.
          </p>
          <Sceau id="sceau-histoire" className="qsj-sceau" />
        </div>
      </section>

      <section className="valeurs anim">
        <div>
          <h2>Fait main</h2>
          <p>Chaque pièce est coupée et cousue à la main, une par une.</p>
        </div>
        <div>
          <h2>Matières choisies</h2>
          <p>Coton bio, lin, double gaze : des tissus doux pour les peaux délicates.</p>
        </div>
        <div>
          <h2>À la commande</h2>
          <p>Je fabrique quand vous commandez : moins de stock, moins de gaspillage.</p>
        </div>
      </section>

      <section className="centre bloc-cta anim">
        <h2>Une question, une envie particulière ?</h2>
        <p>Je réponds à tous les messages avec plaisir.</p>
        <Link href="/contact" className="bouton">Me contacter</Link>
      </section>
    </main>
  );
}
