import { meta } from "@/lib/site";

export const metadata = meta({ titre: "Politique de confidentialité", chemin: "/confidentialite" });

const SECTIONS = [
  ["Qui est responsable de vos données ?", "L'éditrice du site, dont les coordonnées figurent dans les mentions légales. Pour toute question : contact@ohbatife.fr ou la page contact."],
  ["Quelles données sont collectées ?", "Lors d'une commande : nom, prénom, e-mail, téléphone et adresse de livraison. Pour un compte client : e-mail et mot de passe (chiffré). Via le formulaire de contact ou la lettre de l'atelier : nom et e-mail, et le contenu de votre message."],
  ["Pourquoi ?", "Pour fabriquer, expédier et suivre vos commandes, répondre à vos messages et, si vous vous y êtes inscrit·e, vous envoyer la lettre de l'atelier (une fois par mois au plus)."],
  ["Avec qui sont-elles partagées ?", "Uniquement avec les prestataires nécessaires au fonctionnement de la boutique : Supabase (stockage des données), Brevo (envoi des e-mails), Vercel (hébergement du site) et le transporteur pour la livraison. Elles ne sont jamais vendues."],
  ["Combien de temps ?", "Les données de commande sont conservées le temps nécessaire aux obligations comptables (10 ans). Les comptes inactifs et les inscriptions à la lettre sont supprimés sur simple demande ou après 3 ans sans activité."],
  ["Mesure d'audience", "Le site utilise Vercel Analytics, une mesure d'audience anonyme qui ne dépose pas de cookie publicitaire et ne vous suit pas d'un site à l'autre."],
  ["Vos droits", "Vous pouvez accéder à vos données, les corriger, les supprimer, vous opposer à leur utilisation ou vous désinscrire de la lettre à tout moment, en écrivant à contact@ohbatife.fr. En cas de désaccord, vous pouvez saisir la CNIL (cnil.fr)."],
];

export default function Confidentialite() {
  return (
    <main className="page page-etroite texte-long">
      <h1>Politique de confidentialité</h1>
      {SECTIONS.map(([titre, texte]) => (
        <section key={titre}>
          <h2>{titre}</h2>
          <p>{texte}</p>
        </section>
      ))}
    </main>
  );
}
