import Link from "next/link";
import CarteProduit from "../components/CarteProduit";
import { CATEGORIES, produitsDe } from "@/lib/produits";

export const metadata = { title: "Boutique" };

export default async function Boutique({ searchParams }) {
  const { categorie = "tout" } = await searchParams;
  const liste = produitsDe(categorie);

  return (
    <main className="page">
      <h1>Boutique</h1>
      <nav className="filtres">
        {CATEGORIES.map((c) => (
          <Link key={c.id} href={c.id === "tout" ? "/boutique" : `/boutique?categorie=${c.id}`}
            className={categorie === c.id ? "actif" : ""}>
            {c.label}
          </Link>
        ))}
      </nav>
      {liste.length === 0 ? (
        <p className="vide">Cette catégorie arrive bientôt.</p>
      ) : (
        <div className="grille">
          {liste.map((p) => <CarteProduit key={p.slug} p={p} />)}
        </div>
      )}
    </main>
  );
}
