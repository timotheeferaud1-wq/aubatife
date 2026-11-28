"use client";

import { useState } from "react";
import Link from "next/link";
import MannequinLook from "../components/MannequinLook";
import { SLOTS, proposerLook } from "@/lib/looks";
import { prix, TAILLES } from "@/lib/produits";
import { ajouterAuPanier } from "@/lib/panier";

export default function LookClient({ produits, lookInitial }) {
  const [look, setLook] = useState(lookInitial);
  const [actif, setActif] = useState(null);
  const [taille, setTaille] = useState("12 mois");
  const [message, setMessage] = useState("");
  const [tour, setTour] = useState(0); // relance l'animation à chaque nouveau look

  const de = (famille) => produits.filter((p) => p.famille === famille);
  const pieces = SLOTS.map((s) => look[s.id]).filter(Boolean);
  const total = pieces.reduce((s, p) => s + p.prix, 0);

  function changer(slot, sens) {
    const s = SLOTS.find((x) => x.id === slot);
    const liste = [...(s.facultatif ? [null] : []), ...de(s.famille)];
    const i = liste.findIndex((p) => p?.slug === look[slot]?.slug);
    setLook({ ...look, [slot]: liste[(i + sens + liste.length) % liste.length] });
    setActif(null); setMessage("");
  }

  function associer() {
    setLook(proposerLook(produits));
    setActif(null); setMessage(""); setTour((t) => t + 1);
  }

  function toutAjouter() {
    const ajoutes = [], manquants = [];
    pieces.forEach((p) => {
      const t = p.tailles.includes(taille) ? taille : p.tailles.length === 1 ? p.tailles[0] : null;
      if (t) { ajouterAuPanier(p.slug, t, 1); ajoutes.push(p.nomComplet); } else manquants.push(p.nomComplet);
    });
    setMessage(
      `${ajoutes.length} pièce${ajoutes.length > 1 ? "s" : ""} ajoutée${ajoutes.length > 1 ? "s" : ""} au panier.` +
      (manquants.length ? ` Pas en ${taille} : ${manquants.join(", ")}.` : "")
    );
  }

  const pieceActive = actif ? look[actif] : null;

  return (
    <main className="page looks">
      <header className="looks-entete entree">
        <p className="surtitre">Composer un look</p>
        <h1>Besoin d&apos;une idée ?</h1>
        <p className="sous-titre">Associe nos pièces sur le petit mannequin, ou laisse-nous proposer un look qui va bien ensemble. Touche un point pour voir la pièce.</p>
        <Link href="/lookbook" className="lien-souligne">Voir les looks en photo →</Link>
      </header>

      <div className="looks-grille">
        <div className="looks-scene">
          <div key={tour} className="looks-mannequin">
            <MannequinLook look={look} actif={actif} onPoint={setActif} />
          </div>

          {pieceActive && (
            <div className="bulle-produit" role="dialog" aria-label={pieceActive.nomComplet}>
              <button className="bulle-fermer" onClick={() => setActif(null)} aria-label="Fermer">×</button>
              <img src={pieceActive.images[0]} alt="" />
              <div>
                <p className="bulle-nom">{pieceActive.nomComplet}</p>
                <p className="note">{pieceActive.accroche}</p>
                <p className="bulle-prix">{prix(pieceActive.prix)}</p>
                <Link href={`/boutique/${pieceActive.slug}`} className="lien-souligne">Voir la pièce →</Link>
              </div>
            </div>
          )}

          <button className="bouton bouton-plein looks-hasard" onClick={associer}>✨ Associer pour moi</button>
        </div>

        <div className="looks-panneau">
          {SLOTS.map((s) => {
            const p = look[s.id];
            if (!de(s.famille).length) return null;
            return (
              <div key={s.id} className={`slot ${actif === s.id ? "actif" : ""}`}>
                <button className="slot-fleche" onClick={() => changer(s.id, -1)} aria-label={`${s.label} précédent`}>‹</button>
                <button className="slot-centre" onClick={() => p && setActif(s.id)}>
                  {p ? <img src={p.images[0]} alt="" /> : <span className="slot-vide">—</span>}
                  <span>
                    <span className="slot-label">{s.label}</span>
                    <span className="slot-nom">{p ? p.nomComplet : "Sans"}</span>
                    {p && <span className="note">{prix(p.prix)}</span>}
                  </span>
                </button>
                <button className="slot-fleche" onClick={() => changer(s.id, 1)} aria-label={`${s.label} suivant`}>›</button>
              </div>
            );
          })}

          <div className="looks-achat">
            <div className="looks-total"><span>Le look complet</span><strong>{prix(total)}</strong></div>
            <label className="studio-champ">Taille
              <select value={taille} onChange={(e) => { setTaille(e.target.value); setMessage(""); }}>
                {TAILLES.map((t) => <option key={t}>{t}</option>)}
              </select>
            </label>
            <button className="bouton" onClick={toutAjouter} disabled={!pieces.length}>Ajouter tout le look au panier</button>
            {message && <p className="message-etat">{message} <Link href="/panier" className="lien-souligne">Voir le panier</Link></p>}
          </div>
        </div>
      </div>
    </main>
  );
}
