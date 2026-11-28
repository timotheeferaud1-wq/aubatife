import FormulaireContact from "./FormulaireContact";

export const metadata = { title: "Contact" };

export default function Contact() {
  return (
    <main className="page page-etroite">
      <h1>Contact</h1>
      <p className="sous-titre">
        Une question sur une pièce, une commande ou une création sur mesure ?
        Écris-moi, je réponds sous 48 h.
      </p>
      <FormulaireContact />
    </main>
  );
}
