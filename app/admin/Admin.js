"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Logo from "../components/Logo";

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

/* ---------------- Outils communs ---------------- */

// Une demande arrive « en attente de validation ». Validée = paiement reçu et commande confirmée.
const STATUTS = { nouvelle: "En attente de validation", payee: "Validée", expediee: "Validée · expédiée", livree: "Validée · livrée", annulee: "Refusée" };
const VALIDEES = ["payee", "expediee", "livree"];
const estValidee = (c) => VALIDEES.includes(c.statut);
const PERIODES = [["7", "7 jours"], ["30", "30 jours"], ["365", "12 mois"], ["tout", "Depuis le début"]];
const dateCourte = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const dateHeure = (d) => new Date(d).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const premiereImage = (p) => [...(p.produit_images || [])].sort((a, b) => ORDRE_ROLES.indexOf(a.role) - ORDRE_ROLES.indexOf(b.role) || a.ordre - b.ordre)[0]?.url;
const stockTotal = (p) => Object.values(p.stock || {}).reduce((a, b) => a + b, 0);
const stockSuivi = (p) => Object.keys(p.stock || {}).length > 0;
const enRupture = (p) => stockSuivi(p) && stockTotal(p) === 0 && !p.sur_commande;
const nbArticles = (c) => (c.lignes || []).reduce((s, l) => s + l.quantite, 0);

function ventesParProduit(commandes) {
  const v = {};
  for (const c of commandes) {
    if (c.statut === "annulee") continue;
    for (const l of c.lignes || []) {
      const x = (v[l.slug] ||= { quantite: 0, ca: 0 });
      x.quantite += l.quantite;
      x.ca += l.quantite * l.prix_unitaire;
    }
  }
  return v;
}

function Vignette({ p }) {
  const img = premiereImage(p);
  return img ? <img className="bo-vignette" src={img} alt="" loading="lazy" /> : <span className="bo-vignette" style={{ background: p.couleur_hex || "#eee" }} />;
}

function Badge({ ton = "neutre", children }) {
  return <span className={`bo-badge bo-badge-${ton}`}>{children}</span>;
}

const TON_STATUT = { nouvelle: "alerte", payee: "ok", expediee: "info", livree: "ok", annulee: "danger" };

function EtatStock({ p }) {
  if (!stockSuivi(p)) return <span className="bo-gris">Sur commande</span>;
  const n = stockTotal(p);
  if (n === 0) return p.sur_commande ? <span className="bo-gris">0 · sur commande</span> : <Badge ton="danger">Rupture</Badge>;
  return <span>{n} en stock{n <= 2 && <span className="bo-gris"> · bas</span>}</span>;
}

function Interrupteur({ actif, onChange, libelle }) {
  return (
    <button type="button" role="switch" aria-checked={actif} aria-label={libelle}
      className={`bo-switch ${actif ? "on" : ""}`} onClick={(e) => { e.stopPropagation(); onChange(!actif); }}>
      <span />
    </button>
  );
}

function Onglets({ valeur, onChange, options }) {
  return (
    <div className="bo-onglets">
      {options.map(([id, libelle, n]) => (
        <button key={id} className={valeur === id ? "actif" : ""} onClick={() => onChange(id)}>
          {libelle}{n !== undefined && <span className="bo-compte">{n}</span>}
        </button>
      ))}
    </div>
  );
}

function EnteteTri({ id, tri, setTri, children, droite }) {
  const actif = tri.col === id;
  return (
    <th className={droite ? "droite" : ""}>
      <button className={`bo-tri ${actif ? "actif" : ""}`} onClick={() => setTri({ col: id, sens: actif && tri.sens === "desc" ? "asc" : "desc" })}>
        {children}<span aria-hidden="true">{actif ? (tri.sens === "desc" ? "↓" : "↑") : "↕"}</span>
      </button>
    </th>
  );
}

/* ---------------- Vue d'ensemble ---------------- */

function VueEnsemble({ produits, commandes, messages, aller, ouvrirProduit }) {
  const [periode, setPeriode] = useState("30");
  const depuis = periode === "tout" ? 0 : Date.now() - Number(periode) * 864e5;
  const valides = commandes.filter((c) => estValidee(c) && new Date(c.created_at).getTime() >= depuis);
  const ca = valides.reduce((s, c) => s + Number(c.total), 0);
  const articles = valides.reduce((s, c) => s + nbArticles(c), 0);
  const ventes = ventesParProduit(valides);
  const meilleures = produits
    .map((p) => ({ p, ...(ventes[p.slug] || { quantite: 0, ca: 0 }) }))
    .filter((x) => x.quantite > 0)
    .sort((a, b) => b.ca - a.ca)
    .slice(0, 5);

  const aTraiter = [
    { n: commandes.filter((c) => c.statut === "nouvelle").length, libelle: ["demande en attente de validation", "demandes en attente de validation"], aller: "commandes" },
    { n: commandes.filter((c) => c.statut === "payee").length, libelle: ["commande validée à expédier", "commandes validées à expédier"], aller: "commandes" },
    { n: messages.filter((m) => !m.traite).length, libelle: ["message non lu", "messages non lus"], aller: "messages" },
    { n: produits.filter(enRupture).length, libelle: ["produit en rupture", "produits en rupture"], aller: "produits" },
  ];

  return (
    <>
      <div className="bo-titre">
        <h1>Vue d&apos;ensemble</h1>
        <select className="bo-select" value={periode} onChange={(e) => setPeriode(e.target.value)}>
          {PERIODES.map(([id, l]) => <option key={id} value={id}>{l}</option>)}
        </select>
      </div>

      <div className="bo-kpis">
        <div className="bo-carte bo-kpi"><span>Chiffre d&apos;affaires</span><strong>{euros(ca)}</strong></div>
        <div className="bo-carte bo-kpi"><span>Commandes validées</span><strong>{valides.length}</strong></div>
        <div className="bo-carte bo-kpi"><span>Panier moyen</span><strong>{valides.length ? euros(ca / valides.length) : "—"}</strong></div>
        <div className="bo-carte bo-kpi"><span>Articles vendus</span><strong>{articles}</strong></div>
      </div>

      <div className="bo-carte bo-a-traiter">
        {aTraiter.map((x) => (
          <button key={x.libelle[1]} className={x.n ? "" : "calme"} onClick={() => aller(x.aller)}>
            <strong>{x.n}</strong> {x.libelle[x.n > 1 ? 1 : 0]} <span aria-hidden="true">→</span>
          </button>
        ))}
      </div>

      <div className="bo-deux">
        <section className="bo-carte">
          <h2>Meilleures ventes</h2>
          {meilleures.length ? (
            <table className="bo-table">
              <thead><tr><th>Produit</th><th className="droite">Vendus</th><th className="droite">Ventes</th></tr></thead>
              <tbody>
                {meilleures.map(({ p, quantite, ca }) => (
                  <tr key={p.slug} className="cliquable" onClick={() => ouvrirProduit(p.slug)}>
                    <td><div className="bo-produit"><Vignette p={p} /><span><strong>{p.nom}</strong><span className="bo-gris">{p.couleur_label}</span></span></div></td>
                    <td className="droite">{quantite}</td>
                    <td className="droite">{euros(ca)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="bo-vide">Aucune vente sur cette période.</p>}
        </section>

        <section className="bo-carte">
          <h2>Dernières commandes</h2>
          {commandes.length ? (
            <table className="bo-table">
              <thead><tr><th>N°</th><th>Client</th><th>Statut</th><th className="droite">Total</th></tr></thead>
              <tbody>
                {commandes.slice(0, 6).map((c) => (
                  <tr key={c.id} className="cliquable" onClick={() => aller("commandes")}>
                    <td><strong>#{c.numero}</strong><span className="bo-gris bo-bloc">{dateCourte(c.created_at)}</span></td>
                    <td>{c.nom}</td>
                    <td><Badge ton={TON_STATUT[c.statut]}>{STATUTS[c.statut]}</Badge></td>
                    <td className="droite">{euros(c.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="bo-vide">Pas encore de commande. Elles apparaîtront ici dès la première.</p>}
        </section>
      </div>

      <div className="bo-kpis bo-kpis-petits">
        <div className="bo-carte bo-kpi"><span>Produits en ligne</span><strong>{produits.filter((p) => p.actif).length}</strong></div>
        <div className="bo-carte bo-kpi"><span>Produits masqués</span><strong>{produits.filter((p) => !p.actif).length}</strong></div>
        <div className="bo-carte bo-kpi"><span>Pièces en stock</span><strong>{produits.reduce((s, p) => s + stockTotal(p), 0)}</strong></div>
        <div className="bo-carte bo-kpi"><span>Commandes au total</span><strong>{commandes.length}</strong></div>
      </div>
    </>
  );
}

/* ---------------- Produits ---------------- */

function TableProduits({ produits, categories, commandes, api, majProduit, ouvrir }) {
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("tout");
  const [tri, setTri] = useState({ col: "ordre", sens: "asc" });
  const [erreur, setErreur] = useState("");
  const ventes = useMemo(() => ventesParProduit(commandes), [commandes]);
  const nomCategorie = (id) => categories.find((c) => c.id === id)?.nom || "—";

  const filtres = {
    tout: () => true,
    visibles: (p) => p.actif,
    masques: (p) => !p.actif,
    rupture: enRupture,
  };

  const liste = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    const cle = {
      ordre: (p) => p.ordre, nom: (p) => `${p.nom} ${p.couleur_label}`.toLowerCase(), statut: (p) => (p.actif ? 1 : 0),
      stock: (p) => (stockSuivi(p) ? stockTotal(p) : -1), categorie: (p) => nomCategorie(p.categorie_id), prix: (p) => Number(p.prix),
      vendus: (p) => ventes[p.slug]?.quantite || 0, ca: (p) => ventes[p.slug]?.ca || 0,
    }[tri.col];
    return produits
      .filter((p) => filtres[filtre](p) && (!q || `${p.nom} ${p.couleur_label} ${p.slug}`.toLowerCase().includes(q)))
      .sort((a, b) => { const x = cle(a), y = cle(b); return (x < y ? -1 : x > y ? 1 : 0) * (tri.sens === "asc" ? 1 : -1); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [produits, recherche, filtre, tri, ventes]);

  async function basculer(p, actif) {
    setErreur("");
    majProduit(p.slug, { actif });
    try { await api("/api/admin/produits", { methode: "PATCH", corps: { slug: p.slug, champs: { actif } } }); }
    catch (e) { majProduit(p.slug, { actif: !actif }); setErreur(e.message); }
  }

  return (
    <>
      <div className="bo-titre"><h1>Produits</h1></div>
      <div className="bo-carte bo-sans-marge">
        <div className="bo-barre">
          <Onglets valeur={filtre} onChange={setFiltre} options={[
            ["tout", "Tous", produits.length], ["visibles", "En ligne", produits.filter((p) => p.actif).length],
            ["masques", "Masqués", produits.filter((p) => !p.actif).length], ["rupture", "Rupture", produits.filter(enRupture).length],
          ]} />
          <input className="bo-recherche" placeholder="Rechercher un produit…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        </div>
        {erreur && <p className="ess-erreur bo-pad">{erreur}</p>}
        <div className="bo-defile">
          <table className="bo-table">
            <thead>
              <tr>
                <EnteteTri id="nom" tri={tri} setTri={setTri}>Produit</EnteteTri>
                <EnteteTri id="statut" tri={tri} setTri={setTri}>Visible</EnteteTri>
                <EnteteTri id="stock" tri={tri} setTri={setTri}>Stock</EnteteTri>
                <EnteteTri id="categorie" tri={tri} setTri={setTri}>Catégorie</EnteteTri>
                <EnteteTri id="prix" tri={tri} setTri={setTri} droite>Prix</EnteteTri>
                <EnteteTri id="vendus" tri={tri} setTri={setTri} droite>Vendus</EnteteTri>
                <EnteteTri id="ca" tri={tri} setTri={setTri} droite>Ventes</EnteteTri>
              </tr>
            </thead>
            <tbody>
              {liste.map((p) => (
                <tr key={p.slug} className="cliquable" onClick={() => ouvrir(p.slug)}>
                  <td>
                    <div className="bo-produit">
                      <Vignette p={p} />
                      <span>
                        <strong>{p.nom}</strong>
                        <span className="bo-gris"><i className="bo-pastille" style={{ background: p.couleur_hex }} />{p.couleur_label}{p.nouveau && <Badge ton="info">Nouveau</Badge>}</span>
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="bo-visible">
                      <Interrupteur actif={p.actif} libelle={`Afficher ${p.nom} ${p.couleur_label} sur le site`} onChange={(v) => basculer(p, v)} />
                      <span className={p.actif ? "" : "bo-gris"}>{p.actif ? "Oui" : "Non"}</span>
                    </div>
                  </td>
                  <td><EtatStock p={p} /></td>
                  <td>{nomCategorie(p.categorie_id)}</td>
                  <td className="droite">{euros(p.prix)}</td>
                  <td className="droite">{ventes[p.slug]?.quantite || 0}</td>
                  <td className="droite">{euros(ventes[p.slug]?.ca || 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!liste.length && <p className="bo-vide">Aucun produit ne correspond.</p>}
        </div>
      </div>
    </>
  );
}

function Tiroir({ titre, sousTitre, onFermer, children }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onFermer]);
  return (
    <div className="bo-tiroir-fond" onClick={onFermer}>
      <aside className="bo-tiroir" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={titre}>
        <header>
          <div><h2>{titre}</h2>{sousTitre && <p className="bo-gris">{sousTitre}</p>}</div>
          <button className="bo-fermer" onClick={onFermer} aria-label="Fermer">×</button>
        </header>
        <div className="bo-tiroir-corps">{children}</div>
      </aside>
    </div>
  );
}

/* ---------------- Commandes ---------------- */

function Commandes({ commandes, api, majCommande }) {
  const [filtre, setFiltre] = useState(() => (commandes.some((x) => x.statut === "nouvelle") ? "attente" : "tout"));
  const [recherche, setRecherche] = useState("");
  const [ouverte, setOuverte] = useState(null);
  const FILTRES = {
    tout: () => true,
    attente: (x) => x.statut === "nouvelle",
    validees: estValidee,
    refusees: (x) => x.statut === "annulee",
  };
  const [erreur, setErreur] = useState("");

  const liste = commandes.filter((c) => {
    const q = recherche.trim().toLowerCase();
    return FILTRES[filtre](c) && (!q || `${c.numero} ${c.nom} ${c.email}`.toLowerCase().includes(q));
  });
  const c = commandes.find((x) => x.id === ouverte);

  async function changerStatut(cmd, statut) {
    setErreur("");
    const avant = cmd.statut;
    majCommande(cmd.id, { statut });
    try { await api("/api/admin/commandes", { methode: "PATCH", corps: { id: cmd.id, statut } }); }
    catch (e) { majCommande(cmd.id, { statut: avant }); setErreur(e.message); }
  }

  return (
    <>
      <div className="bo-titre"><h1>Commandes</h1></div>
      <div className="bo-carte bo-sans-marge">
        <div className="bo-barre">
          <Onglets valeur={filtre} onChange={setFiltre} options={[
            ["attente", "En attente de validation", commandes.filter(FILTRES.attente).length],
            ["validees", "Validées", commandes.filter(FILTRES.validees).length],
            ["refusees", "Refusées", commandes.filter(FILTRES.refusees).length],
            ["tout", "Toutes", commandes.length],
          ]} />
          <input className="bo-recherche" placeholder="N°, nom ou e-mail…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
        </div>
        {erreur && <p className="ess-erreur bo-pad">{erreur}</p>}
        <div className="bo-defile">
          <table className="bo-table">
            <thead><tr><th>Commande</th><th>Date</th><th>Client</th><th>Articles</th><th>Statut</th><th className="droite">Total</th></tr></thead>
            <tbody>
              {liste.map((x) => (
                <tr key={x.id} className="cliquable" onClick={() => setOuverte(x.id)}>
                  <td><strong>#{x.numero}</strong></td>
                  <td>{dateHeure(x.created_at)}</td>
                  <td>{x.nom}<span className="bo-gris bo-bloc">{x.email}</span></td>
                  <td>{nbArticles(x)}</td>
                  <td><Badge ton={TON_STATUT[x.statut]}>{STATUTS[x.statut]}</Badge></td>
                  <td className="droite">{euros(x.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!liste.length && <p className="bo-vide">{commandes.length ? "Aucune commande ne correspond." : "Pas encore de commande. Elles apparaîtront ici dès la première."}</p>}
        </div>
      </div>

      {c && (
        <Tiroir titre={`${c.statut === "nouvelle" ? "Demande" : "Commande"} #${c.numero}`} sousTitre={dateHeure(c.created_at)} onFermer={() => setOuverte(null)}>
          {c.statut === "nouvelle" && (
            <section className="bo-section bo-decision">
              <p>Demande en attente de validation. Une fois le paiement reçu et tout confirmé avec {c.nom.split(" ")[0]}, valide-la : elle devient une vraie commande.</p>
              <div className="admin-ligne">
                <button className="bouton bouton-plein bouton-petit" onClick={() => changerStatut(c, "payee")}>✓ Valider la commande</button>
                <button className="bouton bouton-clair bouton-petit" onClick={() => changerStatut(c, "annulee")}>✕ Refuser</button>
                <a className="bouton bouton-clair bouton-petit" href={`mailto:${c.email}?subject=${encodeURIComponent(`Votre demande de commande n° ${c.numero}`)}`}>Écrire à la cliente</a>
              </div>
            </section>
          )}
          <label className="bo-champ">Statut
            <select value={c.statut} onChange={(e) => changerStatut(c, e.target.value)}>
              {Object.entries(STATUTS).map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </label>
          <section className="bo-section">
            <h3>Articles</h3>
            <table className="bo-table">
              <thead><tr><th>Produit</th><th>Taille</th><th className="droite">Qté</th><th className="droite">Prix</th><th className="droite">Total</th></tr></thead>
              <tbody>
                {(c.lignes || []).map((l, i) => (
                  <tr key={i}>
                    <td><Link href={`/boutique/${l.slug}`} target="_blank" className="lien-souligne">{l.nom}</Link></td>
                    <td>{l.taille}</td>
                    <td className="droite">{l.quantite}</td>
                    <td className="droite">{euros(l.prix_unitaire)}</td>
                    <td className="droite">{euros(l.prix_unitaire * l.quantite)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr><td colSpan={4}><strong>Total</strong></td><td className="droite"><strong>{euros(c.total)}</strong></td></tr></tfoot>
            </table>
          </section>
          <section className="bo-section">
            <h3>Client</h3>
            <p><strong>{c.nom}</strong></p>
            <p><a href={`mailto:${c.email}`} className="lien-souligne">{c.email}</a></p>
            {c.telephone && <p><a href={`tel:${c.telephone}`}>{c.telephone}</a></p>}
          </section>
          <section className="bo-section">
            <h3>Adresse de livraison</h3>
            <p className="bo-preformate">{c.adresse}</p>
          </section>
          {c.message && <section className="bo-section"><h3>Message du client</h3><p className="bo-preformate">{c.message}</p></section>}
        </Tiroir>
      )}
    </>
  );
}

/* ---------------- Messages ---------------- */

function Messages({ messages, api, majMessage }) {
  const [filtre, setFiltre] = useState("nonlus");
  const [ouvert, setOuvert] = useState(null);
  const liste = messages.filter((m) => filtre === "tout" || !m.traite);
  const m = messages.find((x) => x.id === ouvert);

  async function marquer(msg, traite) {
    majMessage(msg.id, { traite });
    try { await api("/api/admin/messages", { methode: "PATCH", corps: { id: msg.id, traite } }); }
    catch { majMessage(msg.id, { traite: !traite }); }
  }

  return (
    <>
      <div className="bo-titre"><h1>Messages</h1></div>
      <div className="bo-carte bo-sans-marge">
        <div className="bo-barre">
          <Onglets valeur={filtre} onChange={setFiltre} options={[["nonlus", "À traiter", messages.filter((x) => !x.traite).length], ["tout", "Tous", messages.length]]} />
        </div>
        <div className="bo-defile">
          <table className="bo-table">
            <thead><tr><th>Date</th><th>De</th><th>Sujet</th><th>Traité</th></tr></thead>
            <tbody>
              {liste.map((x) => (
                <tr key={x.id} className={`cliquable ${x.traite ? "" : "bo-gras"}`} onClick={() => setOuvert(x.id)}>
                  <td>{dateHeure(x.created_at)}</td>
                  <td>{x.nom}<span className="bo-gris bo-bloc">{x.email}</span></td>
                  <td>{x.sujet || "—"}</td>
                  <td><Interrupteur actif={x.traite} libelle="Marquer comme traité" onChange={(v) => marquer(x, v)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!liste.length && <p className="bo-vide">{messages.length ? "Tout est traité." : "Aucun message reçu pour l'instant."}</p>}
        </div>
      </div>
      {m && (
        <Tiroir titre={m.sujet || "Message"} sousTitre={`${m.nom} · ${dateHeure(m.created_at)}`} onFermer={() => setOuvert(null)}>
          <p className="bo-preformate">{m.message}</p>
          <div className="admin-ligne">
            <a className="bouton bouton-plein bouton-petit" href={`mailto:${m.email}?subject=${encodeURIComponent("Re : " + (m.sujet || "votre message"))}`}>Répondre par e-mail</a>
            <button className="bouton bouton-clair bouton-petit" onClick={() => marquer(m, !m.traite)}>{m.traite ? "Marquer non traité" : "Marquer traité"}</button>
          </div>
        </Tiroir>
      )}
    </>
  );
}

/* ---------------- Page ---------------- */

const MENU = [
  ["accueil", "Vue d'ensemble", "◧"],
  ["commandes", "Commandes", "▤"],
  ["produits", "Produits", "◈"],
  ["messages", "Messages", "✉"],
  ["looks", "Looks", "◎"],
];

function Back({ api, deconnecter }) {
  const [section, setSection] = useState("accueil");
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState("");
  const [produitOuvert, setProduitOuvert] = useState(null);
  const [menuMobile, setMenuMobile] = useState(false);

  const charger = useCallback(async () => {
    try {
      const [p, c, m] = await Promise.all([
        api("/api/admin/produits"),
        api("/api/admin/commandes").catch(() => ({ commandes: [] })),
        api("/api/admin/messages").catch(() => ({ messages: [] })),
      ]);
      setDonnees({ produits: p.produits, categories: p.categories, commandes: c.commandes, messages: m.messages });
    } catch (e) { setErreur(e.message); }
  }, [api]);
  useEffect(() => { charger(); }, [charger]);

  const majListe = (cle, id, champ) => (valeurs) => setDonnees((d) => ({ ...d, [cle]: d[cle].map((x) => (x[champ] === id ? { ...x, ...valeurs } : x)) }));
  const majProduit = (slug, valeurs, communs) => setDonnees((d) => {
    const modele = d.produits.find((x) => x.slug === slug)?.modele;
    const partages = communs ? Object.fromEntries(Object.entries(communs).filter(([k]) => ["nom", "prix", "accroche", "description", "matiere", "categorie_id", "tailles", "sur_commande"].includes(k))) : null;
    return { ...d, produits: d.produits.map((x) => (x.slug === slug ? { ...x, ...valeurs } : partages && x.modele === modele ? { ...x, ...partages } : x)) };
  });
  const aller = (s) => { setSection(s); setMenuMobile(false); window.scrollTo(0, 0); };
  const ouvrirProduit = (slug) => { setSection("produits"); setProduitOuvert(slug); };

  const p = donnees?.produits.find((x) => x.slug === produitOuvert);
  const badges = donnees ? {
    commandes: donnees.commandes.filter((c) => c.statut === "nouvelle").length,
    messages: donnees.messages.filter((m) => !m.traite).length,
  } : {};

  return (
    <div className="bo admin">
      <aside className={`bo-menu ${menuMobile ? "ouvert" : ""}`}>
        <div className="bo-marque">
          <Link href="/" target="_blank"><Logo taille="petit" /></Link>
          <button className="bo-burger" onClick={() => setMenuMobile(!menuMobile)} aria-label="Menu">☰</button>
        </div>
        <nav>
          {MENU.map(([id, libelle, icone]) => (
            <button key={id} className={section === id ? "actif" : ""} onClick={() => aller(id)}>
              <span className="bo-icone" aria-hidden="true">{icone}</span>{libelle}
              {badges[id] > 0 && <span className="bo-compte bo-compte-plein">{badges[id]}</span>}
            </button>
          ))}
        </nav>
        <div className="bo-menu-bas">
          <Link href="/atelier">Atelier photos</Link>
          <Link href="/" target="_blank">Voir la boutique ↗</Link>
          <button onClick={() => deconnecter()}>Se déconnecter</button>
        </div>
      </aside>

      <main className="bo-contenu">
        {erreur ? <p className="ess-erreur">{erreur}</p> : !donnees ? <p className="bo-gris">Chargement…</p> : (
          <>
            {section === "accueil" && <VueEnsemble {...donnees} aller={aller} ouvrirProduit={ouvrirProduit} />}
            {section === "produits" && <TableProduits {...donnees} api={api} majProduit={majProduit} ouvrir={setProduitOuvert} />}
            {section === "commandes" && <Commandes commandes={donnees.commandes} api={api} majCommande={(id, v) => majListe("commandes", id, "id")(v)} />}
            {section === "messages" && <Messages messages={donnees.messages} api={api} majMessage={(id, v) => majListe("messages", id, "id")(v)} />}
            {section === "looks" && <><div className="bo-titre"><h1>Looks</h1></div><Looks api={api} /></>}
          </>
        )}
      </main>

      {p && (
        <Tiroir titre={`${p.nom} · ${p.couleur_label}`} sousTitre={p.actif ? "En ligne sur la boutique" : "Masqué de la boutique"} onFermer={() => setProduitOuvert(null)}>
          <FicheProduit key={p.slug} p={p} categories={donnees.categories} api={api} onMaj={majProduit}
            onCopie={async (slug) => { await charger(); setProduitOuvert(slug); }} />
        </Tiroir>
      )}
    </div>
  );
}

export default function Admin() {
  const [code, setCode] = useState(null);
  const [saisie, setSaisie] = useState("");
  const [refus, setRefus] = useState("");

  useEffect(() => { try { setCode(localStorage.getItem(CLE_CODE) || ""); } catch { setCode(""); } }, []);
  const deconnecter = useCallback((msg = "") => { setCode(""); setRefus(msg); try { localStorage.removeItem(CLE_CODE); } catch {} }, []);
  const api = useApi(code || "", deconnecter);

  if (code === null) return <div className="bo-connexion" />;
  if (!code) {
    return (
      <div className="bo-connexion admin">
        <form className="bo-carte" onSubmit={(e) => { e.preventDefault(); setCode(saisie); setRefus(""); try { localStorage.setItem(CLE_CODE, saisie); } catch {} }}>
          <Logo />
          <h1>Espace boutique</h1>
          <label className="bo-champ">Code d&apos;accès<input type="password" autoFocus value={saisie} onChange={(e) => setSaisie(e.target.value)} /></label>
          {refus && <p className="ess-erreur">{refus}</p>}
          <button className="bouton bouton-plein">Entrer</button>
        </form>
      </div>
    );
  }
  return <Back api={api} deconnecter={deconnecter} />;
}
