"use client";

import { useMemo, useState } from "react";
import CarteProduit from "../components/CarteProduit";
import { memeModele, fondPastille } from "@/lib/produits";

const normaliser = (s = "") => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
const SUGGESTIONS = ["Bloomer", "Pantalon baggy", "Collerette", "Chemise", "Foulard", "Trousse"];

export default function RechercheClient({ produits }) {
  const [q, setQ] = useState("");
  const mots = normaliser(q.trim()).split(/\s+/).filter(Boolean);

  // Chaque mot tapé doit se retrouver dans la pièce (nom, couleur, description, catégorie)
  const resultats = mots.length
    ? produits.filter((p) => {
        const texte = normaliser(`${p.nomComplet} ${p.couleurLabel} ${p.accroche} ${p.description} ${p.categorie} ${p.matiere || ""}`);
        return mots.every((m) => texte.includes(m.replace(/s$/, "")));
      })
    : [];

  // Couleurs proposées : une pastille par couleur présente dans la boutique
  const couleurs = useMemo(() => {
    const vues = new Map();
    for (const p of produits) if (p.couleurLabel && !vues.has(p.couleurLabel)) vues.set(p.couleurLabel, fondPastille(p.couleur, p.couleurHex));
    return [...vues].slice(0, 16);
  }, [produits]);
  const nouveautes = useMemo(() => {
    const n = produits.filter((p) => p.nouveau);
    return (n.length >= 4 ? n : produits).slice(0, 4);
  }, [produits]);

  return (
    <main className="page recherche">
      <h1>Rechercher</h1>
      <div className="recherche-champ">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <input className="champ-recherche" type="search" enterKeyHint="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Une pièce, une couleur…" aria-label="Rechercher une pièce" />
        {q && <button type="button" className="recherche-effacer" onClick={() => setQ("")} aria-label="Effacer">×</button>}
      </div>

      {!mots.length ? (
        <>
          <section className="recherche-bloc">
            <p className="recherche-titre">Recherches fréquentes</p>
            <div className="recherche-puces">
              {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => setQ(s)}>{s}</button>)}
            </div>
          </section>
          <section className="recherche-bloc">
            <p className="recherche-titre">Par couleur</p>
            <div className="recherche-couleurs">
              {couleurs.map(([label, hex]) => (
                <button key={label} type="button" onClick={() => setQ(label)}><i style={{ background: hex }} />{label}</button>
              ))}
            </div>
          </section>
          <section className="recherche-bloc">
            <p className="recherche-titre">Les nouveautés de l&apos;atelier</p>
            <div className="grille">
              {nouveautes.map((p) => <CarteProduit key={p.slug} p={p} couleurs={memeModele(produits, p)} />)}
            </div>
          </section>
        </>
      ) : (
        <>
          <p className="note recherche-compte">{resultats.length} pièce{resultats.length > 1 ? "s" : ""} pour « {q.trim()} »</p>
          {resultats.length === 0 ? (
            <div className="recherche-bloc">
              <p>Aucune pièce ne correspond. Essaie plutôt :</p>
              <div className="recherche-puces">
                {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => setQ(s)}>{s}</button>)}
              </div>
            </div>
          ) : (
            <div className="grille">
              {resultats.map((p) => <CarteProduit key={p.slug} p={p} couleurs={memeModele(produits, p)} />)}
            </div>
          )}
        </>
      )}
    </main>
  );
}
