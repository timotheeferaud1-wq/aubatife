"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { PHOTOS_ATTENDUES, promptPhoto, photosManquantes } from "@/lib/prompts-images";

const LIBELLES = { packshot: "Photo produit", porte: "Porté", detail: "Détail", ambiance: "Ambiance" };

function Produit({ p, code, onMaj }) {
  const [ouvert, setOuvert] = useState(false);
  const [copie, setCopie] = useState("");
  const [envoi, setEnvoi] = useState("");
  const [erreur, setErreur] = useState("");
  const manquantes = photosManquantes(p);
  const reference = p.photos?.find((x) => x.role === "packshot")?.url || p.images[0];

  async function copier(cle, texte) {
    try { await navigator.clipboard.writeText(texte); setCopie(cle); setTimeout(() => setCopie(""), 2000); }
    catch { setErreur("Copie impossible : sélectionne le texte à la main."); }
  }

  async function deposer(role, fichier) {
    if (!fichier) return;
    setErreur(""); setEnvoi(role);
    const form = new FormData();
    form.append("slug", p.slug); form.append("role", role); form.append("image", fichier);
    const res = await fetch("/api/atelier/images", { method: "POST", headers: { "x-code": code }, body: form });
    const json = await res.json().catch(() => ({}));
    setEnvoi("");
    if (!res.ok) return setErreur(json.erreur || "Envoi impossible.");
    onMaj(p.slug, [...(p.photos || []), json]);
  }

  async function retirer(photo) {
    setErreur("");
    const res = await fetch("/api/atelier/images", { method: "DELETE", headers: { "Content-Type": "application/json", "x-code": code }, body: JSON.stringify({ id: photo.id }) });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setErreur(json.erreur || "Suppression impossible.");
    onMaj(p.slug, p.photos.filter((x) => x.id !== photo.id));
  }

  return (
    <article className={`atelier-produit ${manquantes.length ? "incomplet" : "complet"}`}>
      <button className="atelier-tete" onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert}>
        <img src={p.images[0]} alt="" />
        <span>
          <strong>{p.nomComplet}</strong>
          <span className="note">{manquantes.length ? `${manquantes.length} photo${manquantes.length > 1 ? "s" : ""} à faire` : "Complet ✓"}</span>
        </span>
        <span className="atelier-chevron">{ouvert ? "−" : "+"}</span>
      </button>

      {ouvert && (
        <div className="atelier-corps">
          {(p.photos || []).length > 0 && (
            <div className="atelier-actuelles">
              {p.photos.map((ph) => (
                <figure key={ph.id || ph.url}>
                  <img src={ph.url} alt="" />
                  <figcaption>{LIBELLES[ph.role]}</figcaption>
                  {ph.id && <button onClick={() => retirer(ph)} aria-label="Retirer cette photo">×</button>}
                </figure>
              ))}
            </div>
          )}

          {PHOTOS_ATTENDUES.flatMap((a) => Array.from({ length: a.nombre }, (_, i) => ({ ...a, numero: i + 1 }))).map((a) => {
            const fait = (p.photos || []).filter((x) => x.role === a.role).length >= a.numero;
            const cle = `${a.role}-${a.numero}`;
            const prompt = promptPhoto(p, a.role, a.numero);
            return (
              <div key={cle} className={`atelier-tache ${fait ? "faite" : ""}`}>
                <p className="atelier-tache-titre">{fait ? "✓" : "○"} {a.titre}{a.nombre > 1 ? ` ${a.numero}` : ""} <span className="note">· {a.aide}</span></p>
                {!fait && (
                  <>
                    <details>
                      <summary>Voir le prompt</summary>
                      <pre>{prompt}</pre>
                    </details>
                    <div className="atelier-actions">
                      <button className="bouton bouton-petit" onClick={() => copier(cle, prompt)}>{copie === cle ? "Copié ✓" : "Copier le prompt"}</button>
                      <a className="lien-souligne" href={reference} target="_blank" rel="noreferrer">Photo à joindre</a>
                      <label className="bouton bouton-clair bouton-petit atelier-depot">
                        {envoi === a.role ? "Envoi…" : "Déposer la photo"}
                        <input type="file" accept="image/*" onChange={(e) => { deposer(a.role, e.target.files[0]); e.target.value = ""; }} hidden />
                      </label>
                    </div>
                  </>
                )}
              </div>
            );
          })}

          <label className="atelier-autre">
            + Ajouter une photo d&apos;ambiance
            <input type="file" accept="image/*" onChange={(e) => { deposer("ambiance", e.target.files[0]); e.target.value = ""; }} hidden />
          </label>
          {erreur && <p className="ess-erreur">{erreur}</p>}
          <Link href={`/boutique/${p.slug}`} className="note lien-souligne">Voir la fiche sur le site →</Link>
        </div>
      )}
    </article>
  );
}

export default function Atelier({ produits }) {
  const [liste, setListe] = useState(produits);
  const [code, setCode] = useState("");
  const [saisie, setSaisie] = useState("");
  const [filtre, setFiltre] = useState("a-faire");

  useEffect(() => { try { setCode(localStorage.getItem("aubatife-atelier") || ""); } catch {} }, []);
  const enregistrerCode = (e) => { e.preventDefault(); setCode(saisie); try { localStorage.setItem("aubatife-atelier", saisie); } catch {} };
  const majPhotos = (slug, photos) => setListe((l) => l.map((p) => (p.slug === slug ? { ...p, photos, images: photos.length ? photos.map((x) => x.url) : p.images } : p)));

  const aFaire = liste.filter((p) => photosManquantes(p).length);
  const total = liste.reduce((s, p) => s + photosManquantes(p).length, 0);
  const affiches = filtre === "a-faire" ? aFaire : liste;

  return (
    <main className="page page-etroite atelier">
      <p className="surtitre">Outil interne</p>
      <h1>Atelier photos</h1>
      <p className="sous-titre">
        Pour chaque pièce : 1 photo produit HD, 1 détail et 2 photos portées. Copie le prompt, génère l&apos;image dans ton Gemini
        (gratuit avec ton abonnement), puis dépose-la ici : elle apparaît sur le site.
      </p>

      {!code ? (
        <form className="formulaire" onSubmit={enregistrerCode}>
          <label>Code atelier<input type="password" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Le code défini dans Vercel (ADMIN_CODE)" /></label>
          <button className="bouton">Entrer</button>
        </form>
      ) : (
        <>
          <div className="atelier-bilan">
            <strong>{total}</strong> photo{total > 1 ? "s" : ""} à faire sur {aFaire.length} pièce{aFaire.length > 1 ? "s" : ""}
            <div className="studio-choix">
              <button className={filtre === "a-faire" ? "actif" : ""} onClick={() => setFiltre("a-faire")}>À faire</button>
              <button className={filtre === "tout" ? "actif" : ""} onClick={() => setFiltre("tout")}>Tout</button>
            </div>
          </div>
          <div className="atelier-liste">
            {affiches.map((p) => <Produit key={p.slug} p={p} code={code} onMaj={majPhotos} />)}
            {affiches.length === 0 && <p className="vide">Tout est à jour, bravo !</p>}
          </div>
          <button className="bouton-texte note" onClick={() => { setCode(""); try { localStorage.removeItem("aubatife-atelier"); } catch {} }}>Changer de code</button>
        </>
      )}
    </main>
  );
}
