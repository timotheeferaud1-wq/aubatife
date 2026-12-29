import Admin from "./Admin";
import "./nouvelle-da.css";
import "./admin-sombre.css";

export const metadata = { title: "Tableau de bord", robots: { index: false } };

export default function PageAdmin() {
  return <Admin />;
}
