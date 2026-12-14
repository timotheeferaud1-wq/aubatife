import Link from "next/link";

export const metadata = {
  title: "Mentions légales",
  description: "Mentions légales du site Aubatifé : éditrice, hébergement et données personnelles.",
  alternates: { canonical: "/mentions-legales" },
};

export default function MentionsLegales() {
  return (
    <main className="page page-etroite texte-long">
      <h1>Mentions légales</h1>
      <p className="note">Modèle provisoire : le nom de l&apos;éditrice, son statut, son adresse et son numéro SIRET restent à compléter.</p>

      <section>
        <h2>Éditrice du site</h2>
        <p>Aubatifé, vêtements d&apos;enfants cousus main. Statut, adresse et numéro SIRET : à compléter.</p>
        <p>Contact : par la <Link href="/contact" className="lien-souligne">page contact</Link> du site.</p>
      </section>

      <section>
        <h2>Hébergement</h2>
        <p>Le site est hébergé par Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis (vercel.com).</p>
        <p>Les données des commandes et des comptes clients sont stockées par Supabase, dans un centre de données situé en Irlande (Union européenne).</p>
      </section>

      <section>
        <h2>Données personnelles</h2>
        <p>Les informations saisies lors d&apos;une commande ou d&apos;une inscription à la lettre de l&apos;atelier servent uniquement à traiter la commande, à te recontacter et à t&apos;envoyer la lettre si tu l&apos;as demandée. Elles ne sont ni vendues ni cédées.</p>
        <p>Tu peux demander à consulter, corriger ou supprimer tes données à tout moment par la page contact.</p>
      </section>

      <section>
        <h2>Mesure d&apos;audience</h2>
        <p>Le site mesure sa fréquentation et sa vitesse avec Vercel Analytics, sans cookie publicitaire.</p>
      </section>

      <section>
        <h2>Propriété intellectuelle</h2>
        <p>Les textes, photos, dessins et le nom Aubatifé appartiennent à l&apos;atelier. Merci de ne pas les reproduire sans autorisation.</p>
      </section>
    </main>
  );
}
