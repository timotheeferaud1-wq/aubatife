"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import CarteProduit from "../components/CarteProduit";
import { lireFavoris } from "@/lib/favoris";
import { memeModele } from "@/lib/produits";

export default function ListeFavoris({ produits }) {
  const [slugs, setSlugs] = useState(null);
  const [connecte, setConnecte] = useState(null);
  useEffect(() => {
    const maj = () => setSlugs(lireFavoris());
    maj();
    window.addEventListener("favoris-maj", maj);
    window.addEventListener("storage", maj);
    fetch("/api/compte", { cache: "no-store" }).then((r) => r.json()).then((r) => setConnecte(!!r.client)).catch(() => setConnecte(false));
    return () => { window.removeEventListener("favoris-maj", maj); window.removeEventListener("storage", maj); };
  }, []);

  const liste = (slugs || []).map((s) => produits.find((p) => p.slug === s)).filter(Boolean).reverse();

  return (
    <main className="page favoris-page">
      <h1>Mes favoris <span className="favoris-coeur-titre" aria-hidden="true">♥</span></h1>
      <p className="sous-titre">
        {liste.length ? `${liste.length} pièce${liste.length > 1 ? "s" : ""} qui t'${liste.length > 1 ? "ont" : "a"} tapé dans l'œil.` : "Les pièces que tu aimes, réunies au même endroit."}
      </p>

      {connecte === false && (
        <div className="favoris-connexion">
          <p><strong>Retrouve tes favoris partout.</strong> Ils sont gardés sur cet appareil ; connecte-toi pour les avoir aussi sur ton téléphone ou ton ordinateur.</p>
          <Link href="/compte?retour=/favoris" className="bouton bouton-petit">Me connecter</Link>
        </div>
      )}

      {slugs === null ? null : liste.length === 0 ? (
        <div className="vide">
          <p>Pas encore de favori. Touche le ♡ sur une pièce pour la mettre de côté.</p>
          <Link href="/boutique" className="bouton bouton-clair">Découvrir la boutique</Link>
        </div>
      ) : (
        <div className="grille grille-boutique">
          {liste.map((p) => <CarteProduit key={p.slug} p={p} couleurs={memeModele(produits, p)} />)}
        </div>
      )}
    </main>
  );
}
