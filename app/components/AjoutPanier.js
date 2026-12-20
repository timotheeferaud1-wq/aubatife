"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ajouterAuPanier } from "@/lib/panier";
import { prix as formatPrix, GUIDE_TAILLES } from "@/lib/produits";

// Stock par taille : absent = non suivi (cousu à la commande), 0 = épuisé sauf si la pièce est cousue à la commande.
export const dispo = (stock, surCommande, taille) => {
  const n = stock?.[taille];
  if (n === undefined) return { ok: true, enStock: false };
  if (n > 0) return { ok: true, enStock: true, reste: n };
  return { ok: !!surCommande, enStock: false };
};

// Range les tailles en deux lignes courtes, « mois » et « ans », quand elles sont nombreuses.
function grouper(tailles) {
  const lignes = [["mois", /^(\d+) mois$/], ["ans", /^(\d+) ans?$/]].map(([unite, motif]) => ({
    unite, tailles: tailles.filter((t) => motif.test(t)).map((t) => ({ t, court: t.match(motif)[1] })),
  })).filter((l) => l.tailles.length);
  const rangees = lignes.reduce((n, l) => n + l.tailles.length, 0);
  return tailles.length > 5 && rangees === tailles.length ? lignes : null;
}
const hauteur = (t) => GUIDE_TAILLES.find(([x]) => x === t)?.[1];

export default function AjoutPanier({ slug, tailles, stock = {}, surCommande = true, prix, favori }) {
  const unique = tailles.length === 1;
  const [taille, setTaille] = useState(unique && dispo(stock, surCommande, tailles[0]).ok ? tailles[0] : null);
  const [quantite, setQuantite] = useState(1);
  const [etat, setEtat] = useState("");
  const zoneTailles = useRef(null);
  const choisie = taille ? dispo(stock, surCommande, taille) : null;
  const toutEpuise = tailles.every((t) => !dispo(stock, surCommande, t).ok);
  const groupes = grouper(tailles);

  function ajouter() {
    if (!taille) {
      setEtat("choisir");
      zoneTailles.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    ajouterAuPanier(slug, taille, quantite);
    setEtat("ajoute");
  }

  const bouton = (t, texte = t) => {
    const d = dispo(stock, surCommande, t);
    return (
      <button key={t} type="button" disabled={!d.ok} aria-label={t} aria-pressed={t === taille}
        title={!d.ok ? "Épuisé" : d.enStock ? "En stock" : "Cousu à la commande"}
        className={`${t === taille ? "actif" : ""} ${d.enStock ? "en-stock" : ""} ${!d.ok ? "epuise" : ""}`}
        onClick={() => { setTaille(t); setEtat(""); setQuantite(1); }}>
        {texte}
      </button>
    );
  };

  return (
    <div className="ajout-panier">
      {!unique && (
        <div className={`fiche-bloc ${etat === "choisir" ? "a-choisir" : ""}`} ref={zoneTailles}>
          <div className="tailles-tete">
            <p className="libelle">Taille {taille ? <strong>: {taille}</strong> : <span className="tailles-aide">selon l&apos;âge</span>}</p>
            <a href="#guide-tailles" className="lien-souligne tailles-guide"
              onClick={() => { const d = document.getElementById("guide-tailles"); if (d) d.open = true; }}>Guide des tailles</a>
          </div>
          {groupes ? (
            <div className="tailles-groupes">
              {groupes.map((g) => (
                <div key={g.unite} className="tailles-ligne">
                  <span className="tailles-unite">{g.unite}</span>
                  <div className="tailles tailles-compactes">{g.tailles.map(({ t, court }) => bouton(t, court))}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="tailles">{tailles.map((t) => bouton(t))}</div>
          )}
          {etat === "choisir" && <p className="ess-erreur">Choisis une taille.</p>}
        </div>
      )}
      {choisie && (
        <p className="note dispo-taille">
          {!unique && hauteur(taille) && <>{taille} : enfant d&apos;environ {hauteur(taille)}. </>}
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
          {favori && <div className="ligne-achat-favori">{favori}</div>}
          <button className={`bouton bouton-plein ${taille ? "" : "sans-taille"}`} onClick={ajouter}>
            {etat === "ajoute" ? "Ajouté ✓" : taille ? <>Ajouter au panier{prix ? <span className="ligne-achat-prix"> · {formatPrix(prix)}</span> : null}</> : "Choisir une taille"}
          </button>
        </div>
      )}
      {etat === "ajoute" && (
        <p className="message-etat">Ajouté au panier. <Link href="/panier" className="lien-souligne">Voir le panier</Link></p>
      )}
    </div>
  );
}
