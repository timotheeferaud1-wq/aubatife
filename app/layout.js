import "./globals.css";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import Entete from "./components/Entete";
import PiedDePage from "./components/PiedDePage";
import Animations from "./components/Animations";
import BoutonLook from "./components/BoutonLook";
import { chargerCatalogue } from "@/lib/catalogue";
import { URL_SITE, NOM_SITE, SLOGAN, DESCRIPTION_SITE } from "@/lib/site";

export const revalidate = 60;

export const metadata = {
  metadataBase: new URL(URL_SITE),
  title: { default: `${NOM_SITE} · ${SLOGAN}`, template: `%s · ${NOM_SITE}` },
  description: DESCRIPTION_SITE,
  applicationName: NOM_SITE,
  openGraph: {
    type: "website",
    locale: "fr_FR",
    siteName: NOM_SITE,
    title: `${NOM_SITE} · ${SLOGAN}`,
    description: DESCRIPTION_SITE,
    images: [{ url: "/ambiance/accueil-tenues.jpg", width: 1800, height: 1350, alt: "Tenues Aubatifé en velours côtelé" }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, "max-image-preview": "large" },
};

export const viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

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
