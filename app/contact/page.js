import FormulaireContact from "./FormulaireContact";

export const metadata = {
  title: "Contact",
  description: "Une question sur une pièce, une commande ou une création sur mesure pour votre enfant ? Écrivez à l'atelier Aubatifé, réponse sous 48 h.",
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  return (
    <main className="page page-etroite">
      <h1>Contact</h1>
      <p className="sous-titre">
        Une question sur une pièce, une commande ou une création sur mesure ?
        Écrivez-moi ici ou à <a href="mailto:contact@aubatife.fr" className="lien-souligne">contact@aubatife.fr</a>, je réponds sous 48 h.
      </p>
      <FormulaireContact />
    </main>
  );
}
