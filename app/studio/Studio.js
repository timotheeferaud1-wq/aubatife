"use client";

import { useMemo, useState } from "react";
import { construirePrompt, construirePromptPlat, construirePromptProfil, ENFANTS, AGES, POSES, DECORS, FORMATS, FONDS, FORMATS_PLAT } from "@/lib/prompt-studio";

const MAX_PIECES = 3;
const hasard = (liste) => liste[Math.floor(Math.random() * liste.length)];

const Choix = ({ options, valeur, onChange }) => (
  <div className="studio-choix">
    {Object.entries(options).map(([id, o]) => (
      <button key={id} type="button" className={valeur === id ? "actif" : ""} onClick={() => onChange(id)}>
        {o.label || o.fr.split(",")[0].replace(/^d'environ /, "")}
      </button>
    ))}
  </div>
);

export default function Studio({ produits, categories, profils = [] }) {
  const [c, setC] = useState({
    enfant: "fille", age: "18m", pose: "face", cheveux: "", memeEnfant: false,
    pieces: [], libres: [], chaussures: "", decor: "studio", format: "4:5",
    mode: "mannequin", profil: profils[0]?.id || "", fond: "creme", formatPlat: "3:2", avecChaussures: true, inspiration: "",
  });
  const [libre, setLibre] = useState({ type: "", couleur: "", details: "" });
  const [langue, setLangue] = useState("fr");
  const [copie, setCopie] = useState(false);
  const [alerte, setAlerte] = useState("");

  const maj = (champ, valeur) => { setC((x) => ({ ...x, [champ]: valeur })); setCopie(false); };
  const familles = categories.filter((f) => !f.parent);
  const types = categories.filter((t) => t.parent);
  const total = c.pieces.length + c.libres.length;

  function basculer(slug) {
    setAlerte("");
    if (c.pieces.includes(slug)) return maj("pieces", c.pieces.filter((s) => s !== slug));
    if (c.mode === "profil") return maj("pieces", [slug]);
    if (total >= MAX_PIECES) return setAlerte(`${MAX_PIECES} pièces maximum pour un rendu fidèle.`);
    maj("pieces", [...c.pieces, slug]);
  }

  function ajouterLibre() {
    setAlerte("");
    if (!libre.type || !libre.couleur.trim()) return setAlerte("Choisis un type et une couleur pour la pièce imaginée.");
    if (total >= MAX_PIECES) return setAlerte(`${MAX_PIECES} pièces maximum pour un rendu fidèle.`);
    const texte = `${libre.type.toLowerCase()} ${libre.couleur.trim()}${libre.details.trim() ? `, ${libre.details.trim()}` : ""}`;
    maj("libres", [...c.libres, texte]);
    setLibre({ type: "", couleur: "", details: "" });
  }

  function ideeAuHasard() {
    const bas = produits.filter((p) => p.famille === "pantalons");
    const hauts = produits.filter((p) => p.famille === "hauts");
    const acc = produits.filter((p) => p.famille === "accessoires");
    const pieces = [bas.length && hasard(bas).slug, hauts.length && hasard(hauts).slug, acc.length && Math.random() > 0.5 && hasard(acc).slug].filter(Boolean);
    setC((x) => ({
      ...x, pieces, libres: hauts.length ? [] : ["blouse orange brûlé, col Claudine, manches longues"],
      enfant: hasard(Object.keys(ENFANTS)), pose: hasard(Object.keys(POSES)), decor: hasard(Object.keys(DECORS)),
    }));
    setAlerte(""); setCopie(false);
  }

  const plat = c.mode === "plat";
  const modeProfil = c.mode === "profil";
  const resultat = useMemo(
    () => (modeProfil ? construirePromptProfil(c, produits, profils) : plat ? construirePromptPlat(c, produits) : construirePrompt(c, produits)),
    [c, produits, plat, modeProfil, profils]
  );
  const toObj = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { label: v }]));
  const texte = langue === "fr" ? resultat.fr : resultat.en;

  async function copier() {
    try { await navigator.clipboard.writeText(texte); setCopie(true); }
    catch { setAlerte("Copie impossible : sélectionne le texte à la main."); }
  }

  return (
    <main className="page studio">
      <header className="entree">
        <p className="surtitre">Outil interne</p>
        <h1>Studio photo</h1>
        <p className="sous-titre">Compose une tenue sur un petit mannequin, puis copie le prompt dans Gemini avec les photos indiquées. Aucun coût d&apos;API : tout se passe dans ton appli Gemini.</p>
        <div className="studio-modes">
          <Choix options={{ mannequin: { label: "👶 Sur un enfant" }, plat: { label: "🧺 À plat (lookbook)" }, ...(profils.length ? { profil: { label: "📷 Habiller un profil" } } : {}) }} valeur={c.mode} onChange={(v) => { maj("mode", v); if (v === "profil") maj("pieces", c.pieces.slice(0, 1)); }} />
          <button className="bouton bouton-clair" onClick={ideeAuHasard}>🎲 Idée au hasard</button>
        </div>
      </header>

      <div className="studio-grille">
        <div className="studio-reglages">
          {modeProfil && (
            <section className="studio-bloc">
              <h2>1. Le profil</h2>
              <Choix options={Object.fromEntries(profils.map((p) => [p.id, { label: `${p.nom}${p.age ? ` · ${p.age}` : ""}` }]))} valeur={c.profil} onChange={(v) => maj("profil", v)} />
              <p className="note">Choisis ensuite UNE pièce : tu obtiens le prompt pour habiller ce même enfant avec elle, sans rien changer d&apos;autre.</p>
            </section>
          )}
          {!plat && !modeProfil && <section className="studio-bloc">
            <h2>1. Le mannequin</h2>
            <Choix options={{ fille: { label: "Petite fille" }, garcon: { label: "Petit garçon" } }} valeur={c.enfant} onChange={(v) => maj("enfant", v)} />
            <Choix options={{ "9m": { label: "9 mois" }, "18m": { label: "18 mois" }, "2a": { label: "2 ans" }, "3a": { label: "3 ans" } }} valeur={c.age} onChange={(v) => maj("age", v)} />
            <Choix options={POSES} valeur={c.pose} onChange={(v) => maj("pose", v)} />
            <label className="studio-champ">Cheveux (facultatif)
              <input value={c.cheveux} onChange={(e) => maj("cheveux", e.target.value)} placeholder="châtains et bouclés" />
            </label>
            <label className="ess-coche">
              <input type="checkbox" checked={c.memeEnfant} onChange={(e) => maj("memeEnfant", e.target.checked)} />
              Garder le même enfant qu&apos;une photo déjà réussie (je la joindrai)
            </label>
          </section>}

          <section className="studio-bloc">
            <h2>{plat ? "1. Les pièces" : modeProfil ? "2. La pièce à essayer" : "2. La tenue"} <span className="note">({total}/{MAX_PIECES})</span></h2>
            {familles.map((f) => {
              const liste = produits.filter((p) => p.famille === f.id);
              if (!liste.length) return null;
              return (
                <div key={f.id} className="studio-famille">
                  <p className="libelle">{f.nom}</p>
                  <div className="studio-pieces">
                    {liste.map((p) => (
                      <button key={p.slug} type="button" className={c.pieces.includes(p.slug) ? "actif" : ""} onClick={() => basculer(p.slug)}>
                        <img src={p.images[0]} alt="" />
                        <span>{p.nomComplet}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}

            {plat ? (
              <label className="studio-champ">Pièces d&apos;inspiration à ajouter à gauche (facultatif)
                <input value={c.inspiration} onChange={(e) => maj("inspiration", e.target.value)} placeholder="une blouse en gaze de coton écru à col froncé" />
              </label>
            ) : (
            <div className="studio-libre">
              <p className="libelle">Ou une pièce imaginée (pas encore cousue)</p>
              <div className="studio-libre-ligne">
                <select value={libre.type} onChange={(e) => setLibre({ ...libre, type: e.target.value })}>
                  <option value="">Type…</option>
                  {types.map((t) => <option key={t.id} value={t.nom.replace(/s$/, "")}>{t.nom.replace(/s$/, "")}</option>)}
                  <option value="Haut">Autre haut</option>
                  <option value="Gilet">Gilet</option>
                  <option value="Bonnet">Bonnet</option>
                </select>
                <input value={libre.couleur} onChange={(e) => setLibre({ ...libre, couleur: e.target.value })} placeholder="orange brûlé" />
              </div>
              <input value={libre.details} onChange={(e) => setLibre({ ...libre, details: e.target.value })} placeholder="col Claudine, manches longues, en velours milleraies" />
              <button type="button" className="bouton bouton-clair" onClick={ajouterLibre}>Ajouter cette pièce</button>
              {c.libres.map((l, i) => (
                <p key={i} className="studio-libre-ajoutee">
                  ✎ {l} <button type="button" onClick={() => maj("libres", c.libres.filter((_, j) => j !== i))} aria-label="Retirer">×</button>
                </p>
              ))}
            </div>
            )}

            {plat && (
              <label className="ess-coche">
                <input type="checkbox" checked={c.avecChaussures} onChange={(e) => maj("avecChaussures", e.target.checked)} />
                Ajouter une paire de chaussures
              </label>
            )}
            <label className="studio-champ">Chaussures (facultatif)
              <input value={c.chaussures} onChange={(e) => maj("chaussures", e.target.value)} placeholder="petites bottines chelsea en cuir marron" />
            </label>
            {alerte && <p className="ess-erreur">{alerte}</p>}
          </section>

          {!modeProfil && <section className="studio-bloc">
            <h2>{plat ? "2. Le fond" : "3. La photo"}</h2>
            {plat ? (
              <>
                <Choix options={toObj(FONDS)} valeur={c.fond} onChange={(v) => maj("fond", v)} />
                <Choix options={toObj(FORMATS_PLAT)} valeur={c.formatPlat} onChange={(v) => maj("formatPlat", v)} />
              </>
            ) : (
              <>
                <Choix options={DECORS} valeur={c.decor} onChange={(v) => maj("decor", v)} />
                <Choix options={FORMATS} valeur={c.format} onChange={(v) => maj("format", v)} />
              </>
            )}
          </section>}
        </div>

        <aside className="studio-resultat">
          <div className="studio-resultat-entete">
            <h2>Ton prompt</h2>
            {!plat && <div className="studio-langue">
              <button className={langue === "fr" ? "actif" : ""} onClick={() => setLangue("fr")}>FR</button>
              <button className={langue === "en" ? "actif" : ""} onClick={() => setLangue("en")}>EN</button>
            </div>}
          </div>
          <textarea readOnly value={texte} rows={14} onFocus={(e) => e.target.select()} />
          <button className="bouton bouton-plein" onClick={copier}>{copie ? "Copié ✓" : "Copier le prompt"}</button>

          {(resultat.imagesJointes.length > 0 || resultat.refMannequin) && (
            <div className="studio-joindre">
              <p className="libelle">Photos à joindre dans Gemini, dans cet ordre :</p>
              <div className="studio-joindre-liste">
                {resultat.imageBase && (
                  <a href={resultat.imageBase} target="_blank" rel="noreferrer">
                    <img src={resultat.imageBase} alt="" />
                    <span>Image 1 · profil</span>
                  </a>
                )}
                {resultat.imagesJointes.map(({ numero, produit }) => (
                  <a key={produit.slug} href={produit.images[0]} target="_blank" rel="noreferrer">
                    <img src={produit.images[0]} alt="" />
                    <span>Image {numero}</span>
                  </a>
                ))}
                {resultat.refMannequin && (
                  <div className="studio-ref"><span>Image {resultat.refMannequin}</span><small>ta photo réussie du mannequin</small></div>
                )}
              </div>
              <p className="note">Touche une photo pour l&apos;ouvrir, puis appui long → « Enregistrer l&apos;image ».</p>
            </div>
          )}

          {modeProfil && (
            <p className="studio-astuce">Quand le résultat est fidèle, enregistre l&apos;image et envoie-la-moi avec le nom de la pièce : je l&apos;ajoute au profil et elle devient essayable sur le site.</p>
          )}
          <ol className="studio-etapes">
            <li>Ouvre Gemini et choisis le modèle d&apos;images (Nano Banana).</li>
            <li>Joins les photos dans l&apos;ordre indiqué, colle le prompt, envoie.</li>
            <li>Demande 2 ou 3 variantes, garde la plus fidèle aux vêtements.</li>
            <li>Si une couleur dérive : « garde exactement le moutarde de l&apos;image 1 ».</li>
            <li>Enregistre ta meilleure photo d&apos;enfant : coche « même enfant » la prochaine fois.</li>
          </ol>
        </aside>
      </div>
    </main>
  );
}
