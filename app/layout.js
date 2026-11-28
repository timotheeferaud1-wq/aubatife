import "./globals.css";
import Entete from "./components/Entete";
import PiedDePage from "./components/PiedDePage";
import Animations from "./components/Animations";

export const metadata = {
  title: { default: "Aubatifé", template: "%s · Aubatifé" },
  description: "Vêtements pour enfants en velours côtelé, cousus main à la commande.",
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#fbf7f1" };

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>
        <Entete />
        <div className="contenu">{children}</div>
        <PiedDePage />
        <Animations />
      </body>
    </html>
  );
}
