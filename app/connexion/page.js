import { redirect } from "next/navigation";

// L'ancienne page de connexion mène à l'espace client
export default function Connexion() {
  redirect("/compte");
}
