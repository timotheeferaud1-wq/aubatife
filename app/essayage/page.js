"use client";

import { useEffect, useState } from "react";
import Mannequin from "./Mannequin";
import { detourer } from "@/lib/detourage";
import "./essayage.css";

const AGES = [
  { id: "6m", label: "6 mois" },
  { id: "12m", label: "12 mois" },
  { id: "2a", label: "2 ans" },
  { id: "4a", label: "4 ans" },
];
const REGLAGE_DEFAUT = { echelle: 1, x: 0, y: 0 };

function Liste({ titre, items, choisi, choisir }) {
  return (
    <div className="ess-liste">
      <h2>{titre}</h2>
      {items.length === 0 && <p className="ess-vide">Ajoute une pièce ci-dessous.</p>}
      <div className="ess-grille">
        {items.map((p) => (
          <button key={p.id} className={`ess-piece ${choisi === p.id ? "actif" : ""}`} onClick={() => choisir(p.id)}>
            <img src={p.image_url} alt={p.nom} />
            <span>{p.nom}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Reglages({ piece, onChange, onSave, sauve }) {
  if (!piece) return null;
  const r = { ...REGLAGE_DEFAUT, ...piece.reglage };
  const curseur = (cle, label, min, max, pas) => (
    <label className="ess-curseur">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={pas} value={r[cle]}
        onChange={(e) => onChange({ ...r, [cle]: Number(e.target.value) })} />
    </label>
  );
  return (
    <div className="ess-reglages">
      <strong>{piece.nom}</strong>
      {curseur("echelle", "Taille", 0.5, 1.6, 0.01)}
      {curseur("y", "Hauteur", -40, 40, 1)}
      {curseur("x", "Gauche / droite", -40, 40, 1)}
      <div className="ess-reglages-actions">
        <button className="ess-lien" onClick={() => onChange(REGLAGE_DEFAUT)}>Réinitialiser</button>
        <button className="ess-lien" onClick={onSave}>{sauve ? "Enregistré" : "Enregistrer ce réglage"}</button>
      </div>
    </div>
  );
}

export default function Essayage() {
  const [pieces, setPieces] = useState([]);
  const [hautId, setHautId] = useState(null);
  const [basId, setBasId] = useState(null);
  const [age, setAge] = useState("12m");
  const [erreur, setErreur] = useState("");
  const [sauves, setSauves] = useState({});

  const [ajout, setAjout] = useState({ nom: "", type: "haut", fichier: null, sansFond: true });
  const [apercuAjout, setApercuAjout] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  const [ia, setIa] = useState(null);
  const [iaChargement, setIaChargement] = useState(false);

  async function chargerPieces() {
    const res = await fetch("/api/pieces");
    if (res.ok) setPieces(await res.json());
  }
  useEffect(() => { chargerPieces(); }, []);

  const hauts = pieces.filter((p) => p.type === "haut");
  const bas = pieces.filter((p) => p.type === "bas");
  const haut = pieces.find((p) => p.id === hautId);
  const basChoisi = pieces.find((p) => p.id === basId);

  function majReglage(id, reglage) {
    setPieces((ps) => ps.map((p) => (p.id === id ? { ...p, reglage } : p)));
    setSauves((s) => ({ ...s, [id]: false }));
  }
  async function sauverReglage(piece) {
    const res = await fetch("/api/pieces", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: piece.id, reglage: piece.reglage }),
    });
    if (res.ok) setSauves((s) => ({ ...s, [piece.id]: true }));
    else setErreur((await res.json()).erreur);
  }

  async function preparerFichier(fichier, sansFond) {
    setErreur("");
    if (!fichier) return setApercuAjout(null);
    try {
      const pret = sansFond ? await detourer(fichier) : fichier;
      setAjout((a) => ({ ...a, fichier: pret }));
      setApercuAjout(URL.createObjectURL(pret));
    } catch (e) {
      setErreur(e.message);
    }
  }

  async function ajouterPiece(e) {
    e.preventDefault();
    setErreur("");
    if (!ajout.nom.trim() || !ajout.fichier) return setErreur("Donne un nom et une photo à la pièce.");
    setEnvoi(true);
    const form = new FormData();
    form.append("nom", ajout.nom);
    form.append("type", ajout.type);
    form.append("image", ajout.fichier);
    const res = await fetch("/api/pieces", { method: "POST", body: form });
    const json = await res.json();
    setEnvoi(false);
    if (!res.ok) return setErreur(json.erreur);
    setAjout({ nom: "", type: ajout.type, fichier: null, sansFond: ajout.sansFond });
    setApercuAjout(null);
    e.target.reset();
    await chargerPieces();
    ajout.type === "haut" ? setHautId(json.id) : setBasId(json.id);
  }

  async function genererIA(regenerer = false) {
    setErreur("");
    if (!hautId || !basId) return setErreur("Choisis d'abord un haut et un bas.");
    setIaChargement(true);
    setIa(null);
    try {
      const res = await fetch("/api/essayage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ haut_id: hautId, bas_id: basId, age, regenerer }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.erreur);
      setIa(json);
    } catch (e) {
      setErreur(e.message || "Erreur pendant la génération.");
    } finally {
      setIaChargement(false);
    }
  }

  return (
    <main className="ess">
      <a href="/" className="ess-logo">Aubatifé</a>
      <h1>Essayage virtuel</h1>
      <p className="ess-sous">Choisis un haut et un bas : le mannequin les porte instantanément.</p>

      <div className="ess-colonnes">
        <section className="ess-rendu">
          <div className="ess-ages">
            {AGES.map((a) => (
              <button key={a.id} className={age === a.id ? "actif" : ""} onClick={() => { setAge(a.id); setIa(null); }}>
                {a.label}
              </button>
            ))}
          </div>

          <div className="ess-scene">
            <Mannequin age={age} haut={haut} bas={basChoisi} />
          </div>

          <Reglages piece={haut} onChange={(r) => majReglage(haut.id, r)} onSave={() => sauverReglage(haut)} sauve={sauves[haut?.id]} />
          <Reglages piece={basChoisi} onChange={(r) => majReglage(basChoisi.id, r)} onSave={() => sauverReglage(basChoisi)} sauve={sauves[basChoisi?.id]} />

          {erreur && <p className="ess-erreur">{erreur}</p>}

          <details className="ess-ia">
            <summary>Rendu photo réaliste (IA, environ 0,03 € par image)</summary>
            <button className="bouton" onClick={() => genererIA(false)} disabled={iaChargement}>
              {iaChargement ? "Génération en cours…" : "Générer la photo"}
            </button>
            {ia && (
              <div className="ess-resultat">
                <img src={ia.image_url} alt="Rendu porté" />
                <p className="ess-info">{ia.cache ? "Déjà généré, affiché sans frais." : "Nouveau rendu, enregistré pour la prochaine fois."}</p>
                <button className="ess-lien" onClick={() => genererIA(true)} disabled={iaChargement}>Générer une autre version</button>
              </div>
            )}
          </details>
        </section>

        <section>
          <Liste titre="Hauts" items={hauts} choisi={hautId} choisir={(id) => { setHautId(id); setIa(null); }} />
          <Liste titre="Bas" items={bas} choisi={basId} choisir={(id) => { setBasId(id); setIa(null); }} />

          <form className="ess-ajout" onSubmit={ajouterPiece}>
            <h2>Ajouter une pièce</h2>
            <p className="ess-astuce">Pour un bon rendu : vêtement posé à plat, photographié de face, sur un fond uni et clair.</p>
            <input placeholder="Bloomer lin rose" value={ajout.nom} onChange={(e) => setAjout({ ...ajout, nom: e.target.value })} />
            <select value={ajout.type} onChange={(e) => setAjout({ ...ajout, type: e.target.value })}>
              <option value="haut">Haut</option>
              <option value="bas">Bas</option>
            </select>
            <input type="file" accept="image/*" onChange={(e) => {
              const f = e.target.files[0];
              setAjout((a) => ({ ...a, original: f }));
              preparerFichier(f, ajout.sansFond);
            }} />
            <label className="ess-case-a-cocher">
              <input type="checkbox" checked={ajout.sansFond} onChange={(e) => {
                setAjout((a) => ({ ...a, sansFond: e.target.checked }));
                preparerFichier(ajout.original, e.target.checked);
              }} />
              Retirer le fond automatiquement
            </label>
            {apercuAjout && <img className="ess-apercu-ajout" src={apercuAjout} alt="Aperçu de la pièce" />}
            <button className="bouton" disabled={envoi}>{envoi ? "Envoi…" : "Ajouter"}</button>
          </form>
        </section>
      </div>
    </main>
  );
}
