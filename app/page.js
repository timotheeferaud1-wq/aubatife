const collections = [
  { titre: "Toute la collection", couleur: "#e9e1d6" },
  { titre: "Les hauts", couleur: "#dfe4dc" },
  { titre: "Les bas", couleur: "#e8dcdc" },
  { titre: "Les accessoires", couleur: "#dde2e8" },
];

export default function Home() {
  return (
    <>
      <div className="annonce">Bienvenue sur Aubatifé</div>

      <header className="entete">
        <nav className="nav-gauche">
          <a href="/">Accueil</a>
          <a href="#collection">Boutique</a>
          <a href="#contact">Contact</a>
        </nav>
        <a href="/" className="logo">Aubatifé</a>
        <nav className="nav-droite">
          <a href="#">Rechercher</a>
          <a href="#">Se connecter</a>
          <a href="#">Panier (0)</a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-contenu">
          <p className="surtitre">Fait main, fait avec soin</p>
          <h1>Nouvelle collection bientôt disponible</h1>
          <a href="#collection" className="bouton">Découvrir</a>
        </div>
      </section>

      <section className="intro">
        <p>
          Aubatifé imagine et fabrique des pièces en petites séries, dans un
          atelier à taille humaine. Des matières choisies, des finitions soignées,
          et des créations pensées pour durer.
        </p>
      </section>

      <section id="collection" className="collection">
        <h2>La collection</h2>
        <div className="grille">
          {collections.map((c) => (
            <a href="#" className="carte" key={c.titre}>
              <div className="carte-image" style={{ background: c.couleur }} />
              <span className="carte-titre">{c.titre} →</span>
            </a>
          ))}
        </div>
      </section>

      <section className="concept">
        <div className="concept-image" />
        <div className="concept-texte">
          <p className="surtitre">Le concept</p>
          <h2>Créé à la commande</h2>
          <p>
            Chaque pièce est réalisée à la main, uniquement quand vous la
            commandez. Moins de stock, moins de gaspillage, et une gamme
            intemporelle aux couleurs douces.
          </p>
        </div>
      </section>

      <section className="newsletter">
        <h2>Restons en contact</h2>
        <p>Soyez prévenu en premier des prochaines ventes et nouveautés.</p>
        <form className="newsletter-form">
          <input type="email" placeholder="Adresse e-mail" />
          <button type="submit" className="bouton">S&apos;inscrire</button>
        </form>
      </section>

      <footer id="contact" className="pied">
        <nav>
          <a href="#">Recherche</a>
          <a href="#">Conditions générales de vente</a>
          <a href="#">Contact</a>
          <a href="#">Instagram</a>
        </nav>
        <p>© 2026, Aubatifé</p>
      </footer>
    </>
  );
}
