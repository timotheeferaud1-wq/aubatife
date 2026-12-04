"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

const ROLES = { packshot: "Photo produit", porte: "Porté", detail: "Détail", ambiance: "Ambiance" };
const ORDRE_ROLES = Object.keys(ROLES);
const TAILLES_PROPOSEES = ["3 mois", "6 mois", "12 mois", "18 mois", "2 ans", "3 ans", "4 ans", "5 ans", "6 ans", "8 ans", "10 ans", "Taille unique"];
const CLE_CODE = "aubatife-admin";
const euros = (n) => `${Number(n).toFixed(2).replace(".", ",")} €`;

// Appels au serveur avec le code du tableau de bord
function useApi(code, onRefus) {
  return useCallback(async (url, { methode = "GET", corps, formulaire } = {}) => {
    const res = await fetch(url, {
      method: methode,
      headers: { "x-code": code, ...(corps ? { "Content-Type": "application/json" } : {}) },
      body: formulaire || (corps ? JSON.stringify(corps) : undefined),
    });
    const json = await res.json().catch(() => ({}));
    if (res.status === 401) onRefus(json.erreur);
    if (!res.ok) throw new Error(json.erreur || "Erreur inattendue.");
    return json;
  }, [code, onRefus]);
}

/* ---------------- Produits ---------------- */

function Stock({ tailles, stock, onChange }) {
  return (
    <div className="admin-stock">
      {tailles.map((t) => {
        const suivi = Object.prototype.hasOwnProperty.call(stock, t);
        return (
          <label key={t} className={suivi && stock[t] === 0 ? "vide" : ""}>
            <span>{t}</span>
            <input type="number" min="0" inputMode="numeric" placeholder="—" value={suivi ? stock[t] : ""}
              onChange={(e) => {
                const s = { ...stock };
                if (e.target.value === "") delete s[t]; else s[t] = Math.max(0, parseInt(e.target.value, 10) || 0);
                onChange(s);
              }} />
          </label>
        );
      })}
    </div>
  );
}

function Photos({ p, api, onMaj }) {
  const [role, setRole] = useState("packshot");
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const photos = [...(p.produit_images || [])].sort((a, b) => ORDRE_ROLES.indexOf(a.role) - ORDRE_ROLES.indexOf(b.role) || a.ordre - b.ordre);

  async function deposer(fichier) {
    if (!fichier) return;
    setErreur(""); setEnvoi(true);
    const f = new FormData();
    f.append("slug", p.slug); f.append("role", role); f.append("image", fichier);
    try { const ph = await api("/api/atelier/images", { methode: "POST", formulaire: f }); onMaj([...photos, { ...ph, ordre: 99 }]); }
    catch (e) { setErreur(e.message); }
    setEnvoi(false);
  }
  async function retirer(ph) {
    if (!window.confirm("Retirer cette photo du produit ?")) return;
    try { await api("/api/atelier/images", { methode: "DELETE", corps: { id: ph.id } }); onMaj(photos.filter((x) => x.id !== ph.id)); }
    catch (e) { setErreur(e.message); }
  }

  return (
    <div className="admin-photos">
      <div className="atelier-actuelles">
        {photos.map((ph) => (
          <figure key={ph.id}>
            <img src={ph.url} alt="" loading="lazy" />
            <figcaption>{ROLES[ph.role]}</figcaption>
            <button type="button" onClick={() => retirer(ph)} aria-label="Retirer cette photo">×</button>
          </figure>
        ))}
        {!photos.length && <p className="note">Aucune photo pour l&apos;instant.</p>}
      </div>
      <div className="admin-ligne">
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          {ORDRE_ROLES.map((r) => <option key={r} value={r}>{ROLES[r]}</option>)}
        </select>
        <label className="bouton bouton-clair bouton-petit atelier-depot">
          {envoi ? "Envoi…" : "Ajouter une photo"}
          <input type="file" accept="image/*" hidden onChange={(e) => { deposer(e.target.files[0]); e.target.value = ""; }} />
        </label>
      </div>
      <p className="note">La première « Photo produit » est celle affichée dans la boutique.</p>
      {erreur && <p className="ess-erreur">{erreur}</p>}
    </div>
  );
}

function FicheProduit({ p, categories, api, onMaj, onCopie }) {
  const [f, setF] = useState(p);
  const [toutLeModele, setToutLeModele] = useState(false);
  const [etat, setEtat] = useState("");
  const [nouvelleTaille, setNouvelleTaille] = useState("");
  const [coloris, setColoris] = useState({ couleur_label: "", couleur_hex: "#c8b8a8" });
  const modifie = JSON.stringify({ ...f, produit_images: 0 }) !== JSON.stringify({ ...p, produit_images: 0 });
  const maj = (k, v) => { setF((x) => ({ ...x, [k]: v })); setEtat(""); };

  async function enregistrer() {
    setEtat("envoi");
    const champs = {};
    for (const k of ["nom", "couleur_label", "couleur_hex", "prix", "accroche", "description", "matiere", "categorie_id", "tailles", "stock", "sur_commande", "nouveau", "actif", "ordre"]) {
      if (JSON.stringify(f[k]) !== JSON.stringify(p[k])) champs[k] = f[k];
    }
    try { await api("/api/admin/produits", { methode: "PATCH", corps: { slug: p.slug, champs, toutLeModele } }); onMaj(p.slug, f, toutLeModele ? champs : null); setEtat("ok"); }
    catch (e) { setEtat(e.message); }
  }

  async function creerColoris(e) {
    e.preventDefault();
    if (!coloris.couleur_label.trim()) return;
    setEtat("envoi");
    try {
      const { slug } = await api("/api/admin/produits", { methode: "POST", corps: { depuis: p.slug, couleur: coloris.couleur_label, ...coloris } });
      setEtat(""); onCopie(slug);
    } catch (err) { setEtat(err.message); }
  }

  const types = categories.filter((c) => c.parent_id);
  return (
    <div className="admin-fiche">
      <div className="admin-grille">
        <label>Nom du modèle<input value={f.nom} onChange={(e) => maj("nom", e.target.value)} /></label>
        <label>Prix TTC (€)<input type="number" min="0" step="0.5" value={f.prix} onChange={(e) => maj("prix", e.target.value)} /></label>
        <label>Couleur<input value={f.couleur_label} onChange={(e) => maj("couleur_label", e.target.value)} /></label>
        <label>Pastille<input type="color" value={f.couleur_hex || "#c8b8a8"} onChange={(e) => maj("couleur_hex", e.target.value)} /></label>
        <label>Catégorie
          <select value={f.categorie_id} onChange={(e) => maj("categorie_id", e.target.value)}>
            {types.map((c) => <option key={c.id} value={c.id}>{categories.find((x) => x.id === c.parent_id)?.nom} › {c.nom}</option>)}
          </select>
        </label>
        <label>Ordre d&apos;affichage<input type="number" value={f.ordre} onChange={(e) => maj("ordre", e.target.value)} /></label>
      </div>
      <label>Accroche<input value={f.accroche || ""} onChange={(e) => maj("accroche", e.target.value)} /></label>
      <label>Description<textarea rows={3} value={f.description || ""} onChange={(e) => maj("description", e.target.value)} /></label>
      <label>Matière<input value={f.matiere || ""} onChange={(e) => maj("matiere", e.target.value)} /></label>

      <div className="admin-bloc">
        <p className="libelle">Tailles</p>
        <div className="admin-puces">
          {f.tailles.map((t) => (
            <button key={t} type="button" className="actif" title="Retirer"
              onClick={() => { const s = { ...f.stock }; delete s[t]; setF((x) => ({ ...x, tailles: x.tailles.filter((y) => y !== t), stock: s })); }}>{t} ×</button>
          ))}
          <select value={nouvelleTaille} onChange={(e) => {
            const t = e.target.value; setNouvelleTaille("");
            if (t && !f.tailles.includes(t)) maj("tailles", [...f.tailles, t].sort((a, b) => TAILLES_PROPOSEES.indexOf(a) - TAILLES_PROPOSEES.indexOf(b)));
          }}>
            <option value="">+ Ajouter</option>
            {TAILLES_PROPOSEES.filter((t) => !f.tailles.includes(t)).map((t) => <option key={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="admin-bloc">
        <p className="libelle">Stock par taille <span className="note">(vide = non suivi)</span></p>
        <Stock tailles={f.tailles} stock={f.stock || {}} onChange={(s) => maj("stock", s)} />
        <label className="admin-case">
          <input type="checkbox" checked={f.sur_commande} onChange={(e) => maj("sur_commande", e.target.checked)} />
          Stock à 0 : je le couds à la commande (sinon la taille est affichée « épuisée »)
        </label>
      </div>

      <div className="admin-cases">
        <label className="admin-case"><input type="checkbox" checked={f.actif} onChange={(e) => maj("actif", e.target.checked)} /> Visible sur le site</label>
        <label className="admin-case"><input type="checkbox" checked={f.nouveau} onChange={(e) => maj("nouveau", e.target.checked)} /> Badge « Nouveau »</label>
        <label className="admin-case"><input type="checkbox" checked={toutLeModele} onChange={(e) => setToutLeModele(e.target.checked)} /> Appliquer nom, prix, textes et tailles à tous les coloris</label>
      </div>

      <div className="admin-ligne">
        <button className="bouton bouton-plein bouton-petit" disabled={!modifie || etat === "envoi"} onClick={enregistrer}>
          {etat === "envoi" ? "Enregistrement…" : "Enregistrer"}
        </button>
        {modifie && <button className="bouton-texte note" onClick={() => { setF(p); setEtat(""); }}>Annuler</button>}
        {etat === "ok" && <span className="message-etat">Enregistré ✓ Le site est à jour.</span>}
        {etat && !["ok", "envoi"].includes(etat) && <span className="ess-erreur">{etat}</span>}
        <Link href={`/boutique/${p.slug}`} target="_blank" className="lien-souligne note">Voir la fiche →</Link>
      </div>

      <Photos p={p} api={api} onMaj={(photos) => onMaj(p.slug, { produit_images: photos })} />

      <form className="admin-ligne admin-coloris" onSubmit={creerColoris}>
        <span className="note">Nouveau coloris de ce modèle :</span>
        <input placeholder="ex. Vert sapin" value={coloris.couleur_label} onChange={(e) => setColoris({ ...coloris, couleur_label: e.target.value })} />
        <input type="color" value={coloris.couleur_hex} onChange={(e) => setColoris({ ...coloris, couleur_hex: e.target.value })} />
        <button className="bouton bouton-clair bouton-petit">Créer (masqué)</button>
      </form>
    </div>
  );
}

function Produits({ api }) {
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState("");
  const [ouvert, setOuvert] = useState(null);
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("tout");

  const charger = useCallback(() => api("/api/admin/produits").then(setDonnees).catch((e) => setErreur(e.message)), [api]);
  useEffect(() => { charger(); }, [charger]);

  const majProduit = (slug, valeurs, communs) => setDonnees((d) => {
    const modele = d.produits.find((x) => x.slug === slug)?.modele;
    return {
      ...d,
      produits: d.produits.map((x) => x.slug === slug ? { ...x, ...valeurs } : communs && x.modele === modele ? { ...x, ...Object.fromEntries(Object.entries(communs).filter(([k]) => ["nom", "prix", "accroche", "description", "matiere", "categorie_id", "tailles", "sur_commande"].includes(k))) } : x),
    };
  });

  const liste = useMemo(() => {
    if (!donnees) return [];
    const q = recherche.trim().toLowerCase();
    return donnees.produits.filter((p) =>
      (!q || `${p.nom} ${p.couleur_label} ${p.slug}`.toLowerCase().includes(q)) &&
      (filtre === "tout" || (filtre === "masques" && !p.actif) || (filtre === "stock" && Object.values(p.stock || {}).some((n) => n > 0))));
  }, [donnees, recherche, filtre]);

  if (erreur) return <p className="ess-erreur">{erreur}</p>;
  if (!donnees) return <p className="note">Chargement…</p>;

  const totalStock = donnees.produits.reduce((s, p) => s + Object.values(p.stock || {}).reduce((a, b) => a + b, 0), 0);
  return (
    <>
      <div className="atelier-bilan">
        <span><strong>{donnees.produits.length}</strong> produits · <strong>{donnees.produits.filter((p) => !p.actif).length}</strong> masqués · <strong>{totalStock}</strong> pièces en stock</span>
        <div className="studio-choix">
          {[["tout", "Tous"], ["stock", "En stock"], ["masques", "Masqués"]].map(([id, l]) => (
            <button key={id} className={filtre === id ? "actif" : ""} onClick={() => setFiltre(id)}>{l}</button>
          ))}
        </div>
      </div>
      <input className="admin-recherche" placeholder="Rechercher un produit…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
      <div className="atelier-liste">
        {liste.map((p) => {
          const img = [...(p.produit_images || [])].sort((a, b) => ORDRE_ROLES.indexOf(a.role) - ORDRE_ROLES.indexOf(b.role) || a.ordre - b.ordre)[0]?.url;
          const enStock = Object.values(p.stock || {}).reduce((a, b) => a + b, 0);
          return (
            <article key={p.slug} className={`atelier-produit ${p.actif ? "complet" : "incomplet"}`}>
              <button className="atelier-tete" onClick={() => setOuvert(ouvert === p.slug ? null : p.slug)} aria-expanded={ouvert === p.slug}>
                {img ? <img src={img} alt="" /> : <span className="admin-vignette" style={{ background: p.couleur_hex }} />}
                <span>
                  <strong>{p.nom} · {p.couleur_label}</strong>
                  <span className="note">{euros(p.prix)} · {enStock ? `${enStock} en stock` : "stock non renseigné"}{!p.actif && " · masqué"}</span>
                </span>
                <span className="atelier-chevron">{ouvert === p.slug ? "−" : "+"}</span>
              </button>
              {ouvert === p.slug && (
                <div className="atelier-corps">
                  <FicheProduit p={p} categories={donnees.categories} api={api} onMaj={majProduit}
                    onCopie={async (slug) => { await charger(); setOuvert(slug); }} />
                </div>
              )}
            </article>
          );
        })}
        {!liste.length && <p className="vide">Aucun produit ne correspond.</p>}
      </div>
    </>
  );
}

/* ---------------- Looks ---------------- */

function EditeurLook({ look, produits, api, onMaj }) {
  const [f, setF] = useState({ titre: look.titre, description: look.description || "", actif: look.actif, ordre: look.ordre });
  const [choix, setChoix] = useState("");
  const [selection, setSelection] = useState(null);
  const [etat, setEtat] = useState("");
  const cadre = useRef(null);
  const nom = (slug) => { const p = produits.find((x) => x.slug === slug); return p ? `${p.nom} ${p.couleur_label.toLowerCase()}` : slug; };

  async function clic(e) {
    const r = cadre.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100, y = ((e.clientY - r.top) / r.height) * 100;
    setEtat("");
    try {
      if (selection) {
        await api("/api/admin/looks", { methode: "PATCH", corps: { action: "deplacer", point_id: selection, x, y } });
        onMaj({ ...look, look_points: look.look_points.map((p) => (p.id === selection ? { ...p, x, y } : p)) });
        setSelection(null);
      } else if (choix) {
        const pt = await api("/api/admin/looks", { methode: "PATCH", corps: { action: "point", look_id: look.id, produit_slug: choix, x, y } });
        onMaj({ ...look, look_points: [...look.look_points, pt] });
        setChoix("");
      } else setEtat("Choisis d'abord un produit à placer, ou touche un point pour le déplacer.");
    } catch (err) { setEtat(err.message); }
  }

  async function retirer(id) {
    try { await api("/api/admin/looks", { methode: "PATCH", corps: { action: "retirer", point_id: id } }); onMaj({ ...look, look_points: look.look_points.filter((p) => p.id !== id) }); setSelection(null); }
    catch (err) { setEtat(err.message); }
  }

  async function enregistrer() {
    try { await api("/api/admin/looks", { methode: "PATCH", corps: { id: look.id, champs: f } }); onMaj({ ...look, ...f }); setEtat("ok"); }
    catch (err) { setEtat(err.message); }
  }

  return (
    <div className="admin-look">
      <div className="admin-look-cadre" ref={cadre} onClick={clic}>
        <img src={look.image} alt={look.titre} draggable={false} />
        {look.look_points.map((p) => (
          <button key={p.id} type="button" title={nom(p.produit_slug)}
            className={`point-look ${selection === p.id ? "actif" : ""}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}
            onClick={(e) => { e.stopPropagation(); setSelection(selection === p.id ? null : p.id); }}><span /></button>
        ))}
      </div>
      <div className="admin-look-outils">
        <label>Titre<input value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} /></label>
        <label>Description<textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></label>
        <div className="admin-ligne">
          <label className="admin-case"><input type="checkbox" checked={f.actif} onChange={(e) => setF({ ...f, actif: e.target.checked })} /> Visible</label>
          <label className="admin-mini">Ordre<input type="number" value={f.ordre} onChange={(e) => setF({ ...f, ordre: e.target.value })} /></label>
          <button className="bouton bouton-plein bouton-petit" onClick={enregistrer}>Enregistrer</button>
        </div>

        <p className="libelle">Pièces cliquables</p>
        <ul className="admin-points">
          {look.look_points.map((p) => (
            <li key={p.id} className={selection === p.id ? "actif" : ""}>
              <button type="button" className="bouton-texte" onClick={() => setSelection(selection === p.id ? null : p.id)}>{nom(p.produit_slug)}</button>
              <button type="button" className="bouton-texte" aria-label="Retirer" onClick={() => retirer(p.id)}>×</button>
            </li>
          ))}
        </ul>
        {selection
          ? <p className="note">Touche la photo à l&apos;endroit où placer ce point.</p>
          : (
            <select value={choix} onChange={(e) => setChoix(e.target.value)}>
              <option value="">+ Ajouter une pièce…</option>
              {produits.map((p) => <option key={p.slug} value={p.slug}>{p.nom} {p.couleur_label.toLowerCase()}</option>)}
            </select>
          )}
        {choix && <p className="note">Touche la photo sur la pièce.</p>}
        {etat === "ok" && <p className="message-etat">Enregistré ✓</p>}
        {etat && etat !== "ok" && <p className="ess-erreur">{etat}</p>}
      </div>
    </div>
  );
}

function Looks({ api }) {
  const [looks, setLooks] = useState(null);
  const [produits, setProduits] = useState([]);
  const [erreur, setErreur] = useState("");
  const [nouveau, setNouveau] = useState({ titre: "", description: "", image: null });
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    try {
      const [l, p] = await Promise.all([api("/api/admin/looks"), api("/api/admin/produits")]);
      setLooks(l.looks); setProduits(p.produits);
    } catch (e) { setErreur(e.message); }
  }, [api]);
  useEffect(() => { charger(); }, [charger]);

  async function creer(e) {
    e.preventDefault();
    if (!nouveau.titre || !nouveau.image) return setErreur("Titre et photo obligatoires.");
    setEnvoi(true); setErreur("");
    const f = new FormData();
    f.append("titre", nouveau.titre); f.append("description", nouveau.description); f.append("image", nouveau.image);
    try { await api("/api/admin/looks", { methode: "POST", formulaire: f }); setNouveau({ titre: "", description: "", image: null }); await charger(); }
    catch (err) { setErreur(err.message); }
    setEnvoi(false);
  }

  if (!looks) return erreur ? <p className="ess-erreur">{erreur}</p> : <p className="note">Chargement…</p>;
  return (
    <>
      <form className="admin-nouveau-look" onSubmit={creer}>
        <p className="libelle">Nouveau look</p>
        <div className="admin-ligne">
          <input placeholder="Titre" value={nouveau.titre} onChange={(e) => setNouveau({ ...nouveau, titre: e.target.value })} />
          <input placeholder="Description (facultatif)" value={nouveau.description} onChange={(e) => setNouveau({ ...nouveau, description: e.target.value })} />
          <label className="bouton bouton-clair bouton-petit atelier-depot">
            {nouveau.image ? nouveau.image.name.slice(0, 18) : "Choisir la photo"}
            <input type="file" accept="image/*" hidden onChange={(e) => setNouveau({ ...nouveau, image: e.target.files[0] || null })} />
          </label>
          <button className="bouton bouton-plein bouton-petit" disabled={envoi}>{envoi ? "Envoi…" : "Créer (masqué)"}</button>
        </div>
        {erreur && <p className="ess-erreur">{erreur}</p>}
      </form>
      {looks.map((l) => (
        <EditeurLook key={l.id} look={l} produits={produits} api={api}
          onMaj={(maj) => setLooks((ls) => ls.map((x) => (x.id === l.id ? maj : x)))} />
      ))}
    </>
  );
}

/* ---------------- Page ---------------- */

export default function Admin() {
  const [code, setCode] = useState("");
  const [saisie, setSaisie] = useState("");
  const [onglet, setOnglet] = useState("produits");
  const [refus, setRefus] = useState("");

  useEffect(() => { try { setCode(localStorage.getItem(CLE_CODE) || ""); } catch {} }, []);
  const deconnecter = useCallback((msg = "") => { setCode(""); setRefus(msg); try { localStorage.removeItem(CLE_CODE); } catch {} }, []);
  const api = useApi(code, deconnecter);

  return (
    <main className="page admin">
      <p className="surtitre">Outil interne</p>
      <h1>Tableau de bord</h1>
      {!code ? (
        <form className="formulaire page-etroite" onSubmit={(e) => { e.preventDefault(); setCode(saisie); setRefus(""); try { localStorage.setItem(CLE_CODE, saisie); } catch {} }}>
          <label>Code<input type="password" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Le code défini dans Vercel (ADMIN_CODE)" /></label>
          {refus && <p className="ess-erreur">{refus}</p>}
          <button className="bouton">Entrer</button>
        </form>
      ) : (
        <>
          <div className="admin-onglets studio-choix">
            <button className={onglet === "produits" ? "actif" : ""} onClick={() => setOnglet("produits")}>Produits, prix et stock</button>
            <button className={onglet === "looks" ? "actif" : ""} onClick={() => setOnglet("looks")}>Looks cliquables</button>
            <Link href="/atelier" className="lien-souligne note">Atelier photos →</Link>
          </div>
          {onglet === "produits" ? <Produits api={api} /> : <Looks api={api} />}
          <button className="bouton-texte note" onClick={() => deconnecter()}>Se déconnecter</button>
        </>
      )}
    </main>
  );
}
