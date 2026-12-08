import { meta } from "@/lib/site";

export const metadata = { ...meta({ titre: "Mentions légales", chemin: "/mentions-legales" }), robots: { index: true, follow: true } };

// À COMPLÉTER : remplacer chaque valeur entre crochets par les vraies informations (obligatoire pour un site marchand).
const EDITEUR = {
  nom: "[Prénom Nom]",
  statut: "[Entrepreneur individuel / micro-entreprise]",
  adresse: "[Adresse postale de l'atelier]",
  siret: "[Numéro SIRET]",
  email: "contact@ohbatife.fr",
};

export default function MentionsLegales() {
  return (
    <main className="page page-etroite texte-long">
      <h1>Mentions légales</h1>

      <section>
        <h2>Éditrice du site</h2>
        <p>
          Le site aubatife.fr est édité par {EDITEUR.nom}, {EDITEUR.statut}.<br />
          Adresse : {EDITEUR.adresse}<br />
          SIRET : {EDITEUR.siret}<br />
          Contact : {EDITEUR.email} ou via la page contact.<br />
          Directrice de la publication : {EDITEUR.nom}.
        </p>
      </section>

      <section>
        <h2>Hébergement</h2>
        <p>
          Le site est hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (vercel.com).
          Les données de la boutique (catalogue, commandes, comptes) sont stockées chez Supabase Inc. (supabase.com).
        </p>
      </section>

      <section>
        <h2>Propriété intellectuelle</h2>
        <p>
          Les textes, photographies, modèles et le nom Aubatifé sont la propriété de l&apos;éditrice. Toute reproduction
          sans autorisation écrite est interdite.
        </p>
      </section>

      <section>
        <h2>Données personnelles</h2>
        <p>Voir la page <a className="lien-souligne" href="/confidentialite">Confidentialité</a>.</p>
      </section>
    </main>
  );
}
