import "./globals.css";
import Entete from "./components/Entete";
import PiedDePage from "./components/PiedDePage";

export const metadata = {
  title: { default: "Aubatifé", template: "%s · Aubatifé" },
  description: "Créations faites main, en petites séries.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>
        <Entete />
        {children}
        <PiedDePage />
      </body>
    </html>
  );
}
