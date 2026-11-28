"use client";

import { useState } from "react";
import CarteProduit from "../components/CarteProduit";
import { memeModele } from "@/lib/produits";

const normaliser = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function RechercheClient({ produits }) {
  const [q, setQ] = useState("");
  const terme = normaliser(q.trim());
  const resultats = terme
    ? produits.filter((p) => normaliser(`${p.nomComplet} ${p.couleurLabel} ${p.accroche} ${p.description} ${p.categorie}`).includes(terme))
    : [];

  return (
    <main className="page">
      <h1>Rechercher</h1>
      <input className="champ-recherche" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Bloomer, velours, moutarde…" />
      {terme && (
        <p className="note">{resultats.length} résultat{resultats.length > 1 ? "s" : ""}</p>
      )}
      {terme && resultats.length === 0 && <p className="vide">Aucune pièce ne correspond, essaie un autre mot.</p>}
      <div className="grille">
        {resultats.map((p) => <CarteProduit key={p.slug} p={p} couleurs={memeModele(produits, p)} />)}
      </div>
    </main>
  );
}
