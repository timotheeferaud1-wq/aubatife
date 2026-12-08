import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Entete from "./components/Entete";
import PiedDePage from "./components/PiedDePage";
import Animations from "./components/Animations";
import BoutonLook from "./components/BoutonLook";
import { chargerCatalogue } from "@/lib/catalogue";

export const revalidate = 60;

export const metadata = {
  title: { default: "Aubatifé", template: "%s · Aubatifé" },
  description: "Vêtements pour enfants en velours côtelé, cousus main à la commande.",
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#4a4637" };

export default async function RootLayout({ children }) {
  const { categories } = await chargerCatalogue();
  return (
    <html lang="fr">
      <body>
        <Entete categories={categories} />
        <div className="contenu">{children}</div>
        <PiedDePage />
        <BoutonLook />
        <Animations />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
