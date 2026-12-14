import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Entete from "./components/Entete";
import PiedDePage from "./components/PiedDePage";
import Animations from "./components/Animations";
import BoutonLook from "./components/BoutonLook";
import Mesure from "./components/Mesure";
import InviteFavoris from "./components/InviteFavoris";
import { chargerCatalogue } from "@/lib/catalogue";
import { SITE } from "@/lib/site";

export const revalidate = 60;

const DESCRIPTION = "Bloomers, pantalons baggy en velours côtelé et blouses à collerette pour enfants de 3 mois à 6 ans, cousus main à la commande en France. Livraison offerte.";

export const metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Aubatifé · Vêtements d'enfants en velours côtelé, cousus main", template: "%s · Aubatifé" },
  description: DESCRIPTION,
  // Pas de canonique ici : chaque page déclare la sienne (sinon toutes héritent de l'accueil).
  openGraph: {
    type: "website", locale: "fr_FR", siteName: "Aubatifé",
    title: "Aubatifé · Vêtements d'enfants cousus main", description: DESCRIPTION,
    images: [{ url: "/ambiance/accueil-tenues.jpg", width: 1800, height: 1350, alt: "Trois tenues Aubatifé accrochées au mur" }],
  },
  twitter: { card: "summary_large_image" },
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
        <InviteFavoris />
        <Mesure />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
