"use client";

import { useState } from "react";
import Link from "next/link";
import { ajouterAuPanier } from "@/lib/panier";

// Stock par taille : absent = non suivi (cousu à la commande), 0 = épuisé sauf si la pièce est cousue à la commande.
export const dispo = (stock, surCommande, taille) => {
  const n = stock?.[taille];
  if (n === undefined) return { ok: true, enStock: false };
  if (n > 0) return { ok: true, enStock: true, reste: n };
  return { ok: !!surCommande, enStock: false };
};

export default function AjoutPanier({ slug, tailles, stock = {}, surCommande = true }) {
  const unique = tailles.length === 1;
  const [taille, setTaille] = useState(unique && dispo(stock, surCommande, tailles[0]).ok ? tailles[0] : null);
  const [quantite, setQuantite] = useState(1);
  const [etat, setEtat] = useState("");
  const choisie = taille ? dispo(stock, surCommande, taille) : null;
  const toutEpuise = tailles.every((t) => !dispo(stock, surCommande, t).ok);

  function ajouter() {
    if (!taille) return setEtat("choisir");
    ajouterAuPanier(slug, taille, quantite);
    setEtat("ajoute");
  }

  return (
    <div className="ajout-panier">
      {!unique && (
        <div className="fiche-bloc">
          <p className="libelle">Taille {taille && <strong>: {taille}</strong>}</p>
          <div className="tailles">
            {tailles.map((t) => {
              const d = dispo(stock, surCommande, t);
              return (
                <button key={t} type="button" disabled={!d.ok} title={!d.ok ? "Épuisé" : d.enStock ? "En stock" : "Cousu à la commande"}
                  className={`${t === taille ? "actif" : ""} ${d.enStock ? "en-stock" : ""} ${!d.ok ? "epuise" : ""}`}
                  onClick={() => { setTaille(t); setEtat(""); setQuantite(1); }}>
                  {t}
                </button>
              );
            })}
          </div>
          {etat === "choisir" && <p className="ess-erreur">Choisis une taille.</p>}
        </div>
      )}
      {choisie && (
        <p className="note dispo-taille">
          {choisie.enStock ? `● En stock${choisie.reste <= 2 ? ` (plus que ${choisie.reste})` : ""} : expédié sous 48 h` : "○ Cousu pour toi à la commande : 2 à 3 semaines"}
        </p>
      )}
      {toutEpuise ? (
        <p className="message-etat">Épuisé pour le moment. <Link href="/contact" className="lien-souligne">Me prévenir</Link></p>
      ) : (
        <div className="ligne-achat">
          <div className="quantite">
            <button type="button" onClick={() => setQuantite(Math.max(1, quantite - 1))} aria-label="Moins">−</button>
            <span>{quantite}</span>
            <button type="button" aria-label="Plus"
              onClick={() => setQuantite(choisie?.enStock && !surCommande ? Math.min(choisie.reste, quantite + 1) : quantite + 1)}>+</button>
          </div>
          <button className="bouton bouton-plein" onClick={ajouter}>Ajouter au panier</button>
        </div>
      )}
      {etat === "ajoute" && (
        <p className="message-etat">Ajouté au panier. <Link href="/panier" className="lien-souligne">Voir le panier</Link></p>
      )}
    </div>
  );
}
