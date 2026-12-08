import { meta } from "@/lib/site";
import FormulaireContact from "./FormulaireContact";

export const metadata = meta({ titre: "Contact", description: "Une question sur une pièce, une commande ou une création sur mesure ? Écrivez à l'atelier Aubatifé.", chemin: "/contact" });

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
