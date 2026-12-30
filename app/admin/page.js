import Admin from "./Admin";
import "./nouvelle-da.css";
import "./admin-sombre.css";

export const metadata = { title: "Tableau de bord", robots: { index: false },
  // Installable comme une app (Safari : Fichier › Ajouter au Dock), pour recevoir les notifications
  manifest: "/admin.webmanifest", appleWebApp: { capable: true, title: "Aubatifé" } };

export default function PageAdmin() {
  return <Admin />;
}
