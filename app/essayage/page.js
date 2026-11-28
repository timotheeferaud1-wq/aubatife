"use client";

import { useEffect, useState } from "react";
import "./essayage.css";

const AGES = [
  { id: "6m", label: "6 mois" },
  { id: "12m", label: "12 mois" },
  { id: "2a", label: "2 ans" },
  { id: "4a", label: "4 ans" },
];

export default function Essayage() {
  const [pieces, setPieces] = useState([]);
  const [hautId, setHautId] = useState(null);
  const [basId, setBasId] = useState(null);
  const [age, setAge] = useState("12m");
  const [resultat, setResultat] = useState(null);
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [ajout, setAjout] = useState({ nom: "", type: "haut", image: null });
  const [envoi, setEnvoi] = useState(false);

  async function chargerPieces() {
    const res = await fetch("/api/pieces");
    if (res.ok) setPieces(await res.json());
  }
  useEffect(() => { chargerPieces(); }, []);

  const hauts = pieces.filter((p) => p.type === "haut");
  const bas = pieces.filter((p) => p.type === "bas");
  const haut = pieces.find((p) => p.id === hautId);
  const basChoisi = pieces.find((p) => p.id === basId);

  async function generer(regenerer = false) {
    setErreur("");
    if (!hautId || !basId) return setErreur("Choisis d'abord un haut et un bas.");
    setChargement(true);
    setResultat(null);
    try {
      const res = await fetch("/api/essayage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ haut_id: hautId, bas_id: basId, age, regenerer }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.erreur);
      setResultat(json);
    } catch (e) {
      setErreur(e.message || "Erreur pendant la génération.");
    } finally {
      setChargement(false);
    }
  }

  async function ajouterPiece(e) {
    e.preventDefault();
    setErreur("");
    if (!ajout.nom.trim() || !ajout.image) return setErreur("Donne un nom et une photo à la pièce.");
    setEnvoi(true);
    const form = new FormData();
    form.append("nom", ajout.nom);
    form.append("type", ajout.type);
    form.append("image", ajout.image);
    const res = await fetch("/api/pieces", { method: "POST", body: form });
    const json = await res.json();
    setEnvoi(false);
    if (!res.ok) return setErreur(json.erreur);
    setAjout({ nom: "", type: ajout.type, image: null });
    e.target.reset();
    chargerPieces();
  }

  const Liste = ({ titre, items, choisi, choisir }) => (
    <div className="ess-liste">
      <h2>{titre}</h2>
      {items.length === 0 && <p className="ess-vide">Ajoute une pièce ci-dessous.</p>}
      <div className="ess-grille">
        {items.map((p) => (
          <button
            key={p.id}
            className={`ess-piece ${choisi === p.id ? "actif" : ""}`}
            onClick={() => { choisir(p.id); setResultat(null); }}
          >
            <img src={p.image_url} alt={p.nom} />
            <span>{p.nom}</span>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <main className="ess">
      <a href="/" className="ess-logo">Aubatifé</a>
      <h1>Essayage virtuel</h1>
      <p className="ess-sous">Choisis un haut et un bas pour voir le rendu porté.</p>

      <div className="ess-colonnes">
        <section>
          <Liste titre="Hauts" items={hauts} choisi={hautId} choisir={setHautId} />
          <Liste titre="Bas" items={bas} choisi={basId} choisir={setBasId} />

          <form className="ess-ajout" onSubmit={ajouterPiece}>
            <h2>Ajouter une pièce</h2>
            <input
              placeholder="Bloomer lin rose"
              value={ajout.nom}
              onChange={(e) => setAjout({ ...ajout, nom: e.target.value })}
            />
            <select value={ajout.type} onChange={(e) => setAjout({ ...ajout, type: e.target.value })}>
              <option value="haut">Haut</option>
              <option value="bas">Bas</option>
            </select>
            <input type="file" accept="image/*" onChange={(e) => setAjout({ ...ajout, image: e.target.files[0] })} />
            <button className="bouton" disabled={envoi}>{envoi ? "Envoi…" : "Ajouter"}</button>
          </form>
        </section>

        <section className="ess-rendu">
          {/* Aperçu instantané et gratuit : la tenue posée à plat */}
          <div className="ess-apercu">
            <div className="ess-case">{haut ? <img src={haut.image_url} alt={haut.nom} /> : <span>Haut</span>}</div>
            <div className="ess-case">{basChoisi ? <img src={basChoisi.image_url} alt={basChoisi.nom} /> : <span>Bas</span>}</div>
          </div>

          <div className="ess-ages">
            {AGES.map((a) => (
              <button
                key={a.id}
                className={age === a.id ? "actif" : ""}
                onClick={() => { setAge(a.id); setResultat(null); }}
              >
                {a.label}
              </button>
            ))}
          </div>

          <button className="bouton" onClick={() => generer(false)} disabled={chargement}>
            {chargement ? "Génération en cours…" : "Voir porté"}
          </button>
          {erreur && <p className="ess-erreur">{erreur}</p>}

          {resultat && (
            <div className="ess-resultat">
              <img src={resultat.image_url} alt="Rendu porté" />
              <p className="ess-info">
                {resultat.cache ? "Déjà généré, affiché sans frais." : "Nouveau rendu, enregistré pour la prochaine fois."}
              </p>
              <button className="ess-lien" onClick={() => generer(true)} disabled={chargement}>
                Générer une autre version
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
