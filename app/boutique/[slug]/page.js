import Link from "next/link";
import { notFound } from "next/navigation";
import { PRODUITS, produit, prix } from "@/lib/produits";
import AjoutPanier from "../../components/AjoutPanier";

export function generateStaticParams() {
  return PRODUITS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const p = produit((await params).slug);
  return { title: p ? p.nom : "Produit" };
}

export default async function FicheProduit({ params }) {
  const p = produit((await params).slug);
  if (!p) notFound();

  return (
    <main className="page fiche">
      <div className="fiche-image" style={{ background: p.fond }}>
        <img src={p.image} alt={p.nom} />
      </div>
      <div className="fiche-texte">
        <Link href="/boutique" className="retour">← Boutique</Link>
        <h1>{p.nom}</h1>
        <p className="fiche-prix">{prix(p.prix)}</p>
        <p>{p.description}</p>
        <p className="surtitre">Taille</p>
        <AjoutPanier slug={p.slug} tailles={p.tailles} />
        <p className="note">Fabriqué à la commande : comptez environ 2 semaines avant l&apos;expédition.</p>
      </div>
    </main>
  );
}
