"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { lirePanier, ecrirePanier } from "@/lib/panier";
import { produit, prix } from "@/lib/produits";

export default function Panier() {
  const [lignes, setLignes] = useState(null);
  useEffect(() => setLignes(lirePanier()), []);

  function changer(i, delta) {
    const suivantes = lignes
      .map((l, j) => (j === i ? { ...l, quantite: l.quantite + delta } : l))
      .filter((l) => l.quantite > 0);
    setLignes(suivantes);
    ecrirePanier(suivantes);
  }

  if (lignes === null) return <main className="page" />;

  const detail = lignes.map((l) => ({ ...l, p: produit(l.slug) })).filter((l) => l.p);
  const total = detail.reduce((s, l) => s + l.p.prix * l.quantite, 0);

  return (
    <main className="page page-etroite">
      <h1>Panier</h1>
      {detail.length === 0 ? (
        <div className="vide">
          <p>Ton panier est vide.</p>
          <Link href="/boutique" className="bouton">Découvrir la boutique</Link>
        </div>
      ) : (
        <>
          <ul className="panier">
            {detail.map((l, i) => (
              <li key={`${l.slug}-${l.taille}`}>
                <div className="panier-image" style={{ background: l.p.fond }}><img src={l.p.image} alt="" /></div>
                <div className="panier-info">
                  <Link href={`/boutique/${l.slug}`}>{l.p.nom}</Link>
                  <span className="note">{l.taille}</span>
                </div>
                <div className="quantite">
                  <button onClick={() => changer(i, -1)} aria-label="Retirer un">−</button>
                  <span>{l.quantite}</span>
                  <button onClick={() => changer(i, 1)} aria-label="Ajouter un">+</button>
                </div>
                <span>{prix(l.p.prix * l.quantite)}</span>
              </li>
            ))}
          </ul>
          <div className="panier-total">
            <span>Total</span>
            <strong>{prix(total)}</strong>
          </div>
          <p className="note">Le paiement en ligne arrive bientôt. En attendant, envoie ta commande via la page contact.</p>
          <Link href="/contact" className="bouton">Passer commande</Link>
        </>
      )}
    </main>
  );
}
