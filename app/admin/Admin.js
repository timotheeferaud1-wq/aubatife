"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Logo from "../components/Logo";
import TableauDeBord from "./TableauDeBord";
import SurMesure from "./SurMesure";
import Notifications from "./Notifications";
import { detailCommande } from "@/lib/site";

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

function EditeurLook({ look, produits, api, onMaj, position, total, onMonter, onDescendre }) {
  const [f, setF] = useState({ titre: look.titre, description: look.description || "", actif: look.actif });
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
        <div className="admin-look-reglages">
          <label className="interrupteur">
            <input type="checkbox" role="switch" checked={f.actif} onChange={(e) => setF({ ...f, actif: e.target.checked })} />
            <span className="interrupteur-piste" aria-hidden="true"><span /></span>
            <span>{f.actif ? "Visible sur le site" : "Masqué"}</span>
          </label>
          <div className="admin-position" aria-label="Position">
            <button type="button" onClick={onMonter} disabled={position === 1} aria-label="Monter">↑</button>
            <span>Position <strong>{position}</strong> / {total}</span>
            <button type="button" onClick={onDescendre} disabled={position === total} aria-label="Descendre">↓</button>
          </div>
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

  // Monter ou descendre un look d'un cran : les positions sont renumérotées 1, 2, 3…
  async function deplacer(i, sens) {
    const j = i + sens;
    if (j < 0 || j >= looks.length) return;
    const avant = looks;
    const apres = [...looks];
    [apres[i], apres[j]] = [apres[j], apres[i]];
    setLooks(apres.map((x, k) => ({ ...x, ordre: k + 1 })));
    try { await api("/api/admin/looks", { methode: "PATCH", corps: { action: "reordonner", ids: apres.map((x) => x.id) } }); }
    catch (e) { setLooks(avant); setErreur(e.message); }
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
      {looks.map((l, i) => (
        <EditeurLook key={l.id} look={l} produits={produits} api={api} position={i + 1} total={looks.length}
          onMonter={() => deplacer(i, -1)} onDescendre={() => deplacer(i, 1)}
          onMaj={(maj) => setLooks((ls) => ls.map((x) => (x.id === l.id ? maj : x)))} />
      ))}
    </>
  );
}

/* ---------------- Outils communs ---------------- */

// Une demande arrive « en attente de validation ». Validée = paiement reçu et commande confirmée.
const STATUTS = { sur_mesure_a_valider: "Sur mesure à valider", sur_mesure_precision: "Sur mesure : précision demandée", sur_mesure_refusee: "Sur mesure refusée", attente_paiement: "Paiement en cours", abandonnee: "Paiement abandonné", nouvelle: "Demande sans paiement", payee: "Nouvelle commande", preparation: "En création", expediee: "Expédiée", livree: "Livrée", annulee: "Annulée" };
const VALIDEES = ["payee", "preparation", "expediee", "livree"];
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
    if (["annulee", "attente_paiement", "abandonnee", "sur_mesure_a_valider", "sur_mesure_precision", "sur_mesure_refusee"].includes(c.statut)) continue;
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

const TON_STATUT = { sur_mesure_a_valider: "alerte", sur_mesure_precision: "info", sur_mesure_refusee: "danger", attente_paiement: "neutre", abandonnee: "danger", nouvelle: "alerte", payee: "alerte", preparation: "info", expediee: "info", livree: "ok", annulee: "danger" };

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

function VueEnsemble({ produits, commandes, messages, aller, ouvrirProduit, ouvrirCommande }) {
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
    { n: commandes.filter((c) => c.statut === "nouvelle").length, libelle: ["demande sans paiement", "demandes sans paiement"], aller: "commandes" },
    { n: commandes.filter((c) => c.statut === "payee").length, libelle: ["nouvelle commande à lancer", "nouvelles commandes à lancer"], aller: "commandes" },
    { n: commandes.filter((c) => c.statut === "preparation").length, libelle: ["commande en création", "commandes en création"], aller: "commandes" },
    { n: commandes.filter((c) => ["payee", "preparation"].includes(c.statut) && c.date_echeance && c.date_echeance < new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })).length, libelle: ["commande en retard", "commandes en retard"], aller: "commandes" },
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
                  <tr key={c.id} className="cliquable" onClick={() => ouvrirCommande(c.id)}>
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

/* ---------------- Commandes : Kanban ---------------- */

// Chaque passage à l'étape suivante peut envoyer un mail à la cliente (création, expédition) ;
// l'avis est demandé automatiquement 5 jours après la livraison.
const COLONNES = [
  ["nouvelle", "Demandes sans paiement", "Anciennes demandes, avant le paiement en ligne"],
  ["payee", "Nouvelles commandes", "Payées, à lancer en création"],
  ["preparation", "En création", "Pièces en cours de couture"],
  ["expediee", "Expédiées", "Colis remis au transporteur"],
  ["livree", "Livrées", "Avis demandé 5 jours après"],
];
const ETAPES_DEPLACEMENT = [...COLONNES.filter(([id]) => id !== "nouvelle"), ["annulee", "Annulée"]];
const ORDRE_ETAPES = ["nouvelle", "payee", "preparation", "expediee", "livree", "annulee"];
const TRANSPORTEURS = [["colissimo", "Colissimo"], ["lettre_suivie", "La Poste (lettre suivie)"], ["mondial_relay", "Mondial Relay"], ["autre", "Autre"]];
const LIENS_SUIVI = {
  colissimo: (n) => `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(n)}`,
  lettre_suivie: (n) => `https://www.laposte.fr/outils/suivre-vos-envois?code=${encodeURIComponent(n)}`,
  mondial_relay: (n) => `https://www.mondialrelay.fr/suivi-de-colis/?NumeroExpedition=${encodeURIComponent(n)}`,
};
const aujourdhui = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
const plusJours = (iso, n) => { const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const joursAvant = (iso) => Math.round((new Date(`${iso}T12:00:00Z`) - new Date(`${aujourdhui()}T12:00:00Z`)) / 864e5);
const dateJour = (iso) => (iso ? new Date(`${iso}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" }) : "—");
const villeDe = (c) => (c.code_postal ? `${c.code_postal} ${c.ville || ""}` : (c.adresse || "").split("\n").pop());
const cleClient = (c) => String(c.email || "").toLowerCase();

function Echeance({ c }) {
  if (!["payee", "preparation"].includes(c.statut) || !c.date_echeance) return null;
  const j = joursAvant(c.date_echeance);
  const ton = j < 0 ? "danger" : j <= 2 ? "alerte" : "neutre";
  const texte = j < 0 ? `En retard de ${-j} j` : j === 0 ? "À expédier aujourd'hui" : `Expédition ${dateJour(c.date_echeance)} · J-${j}`;
  return <Badge ton={ton}>{texte}</Badge>;
}

function Modale({ titre, onFermer, children }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onFermer]);
  return (
    <div className="bo-modale-fond" onClick={onFermer}>
      <div className="bo-modale" role="dialog" aria-label={titre} onClick={(e) => e.stopPropagation()}>
        <header><h2>{titre}</h2><button className="bo-fermer" onClick={onFermer} aria-label="Fermer">×</button></header>
        {children}
      </div>
    </div>
  );
}

// Toute la logique des garde-fous : chaque changement d'étape passe par cette fenêtre.
function ModaleTransition({ cmd, vers, api, onFait, onAnnuler }) {
  const [echeance, setEcheance] = useState(cmd.date_echeance || plusJours(aujourdhui(), 7));
  const [livraison, setLivraison] = useState(cmd.date_livraison_prevue || plusJours(aujourdhui(), 10));
  const [suivi, setSuivi] = useState(cmd.numero_suivi || "");
  const [transporteur, setTransporteur] = useState(cmd.transporteur || "colissimo");
  const [envoyerMail, setEnvoyerMail] = useState(true);
  const [etat, setEtat] = useState({ envoi: false, erreur: "" });
  const de = STATUTS[cmd.statut], a = STATUTS[vers];
  const recule = ORDRE_ETAPES.indexOf(vers) < ORDRE_ETAPES.indexOf(cmd.statut) && vers !== "annulee";
  const prenom = cmd.prenom || cmd.nom.split(" ")[0];
  const peutValider = vers === "expediee" ? suivi.trim().length >= 6 : true;

  async function valider(e) {
    e.preventDefault();
    if (!peutValider) return;
    setEtat({ envoi: true, erreur: "" });
    const corps = { id: cmd.id, statut: vers };
    if (vers === "preparation") Object.assign(corps, { date_echeance: echeance, date_livraison_prevue: livraison, envoyerMail: envoyerMail && !recule });
    if (vers === "expediee") Object.assign(corps, { numero_suivi: suivi.trim(), transporteur, envoyerMail: envoyerMail && !recule, date_livraison_prevue: livraison });
    try {
      const r = await api("/api/admin/commandes", { methode: "PATCH", corps });
      onFait(r.commande, r.mail);
    } catch (err) { setEtat({ envoi: false, erreur: err.message }); }
  }

  const titres = {
    nouvelle: "Remettre en demande", payee: "Remettre en nouvelle commande", preparation: "Lancer la création",
    expediee: "Expédier la commande", livree: "Marquer comme livrée", annulee: "Annuler la commande",
  };
  return (
    <Modale titre={`${titres[vers]} · #${cmd.numero}`} onFermer={onAnnuler}>
      <form className="bo-modale-corps" onSubmit={valider}>
        <p className="bo-gris">{cmd.nom} · {euros(cmd.total)} · {de} → <strong>{a}</strong></p>

        {vers === "preparation" && (
          <>
            <div className="bo-grille-2">
              <label className="bo-champ">Expédition prévue<input type="date" value={echeance} onChange={(e) => setEcheance(e.target.value)} /></label>
              <label className="bo-champ">Livraison prévue<input type="date" value={livraison} onChange={(e) => setLivraison(e.target.value)} /></label>
            </div>
            {!recule && (
              <label className="bo-coche"><input type="checkbox" checked={envoyerMail} onChange={(e) => setEnvoyerMail(e.target.checked)} />
                Envoyer à {prenom} le mail « Ta pièce est en cours de création » (avec la date d&apos;expédition prévue)</label>
            )}
          </>
        )}

        {vers === "expediee" && (
          <>
            <label className="bo-champ">Numéro de suivi *<input autoFocus value={suivi} onChange={(e) => setSuivi(e.target.value.toUpperCase())} placeholder="6A12345678901" /></label>
            <div className="bo-grille-2">
              <label className="bo-champ">Transporteur
                <select value={transporteur} onChange={(e) => setTransporteur(e.target.value)}>{TRANSPORTEURS.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select>
              </label>
              <label className="bo-champ">Livraison prévue<input type="date" value={livraison} onChange={(e) => setLivraison(e.target.value)} /></label>
            </div>
            {!recule && (
              <label className="bo-coche"><input type="checkbox" checked={envoyerMail} onChange={(e) => setEnvoyerMail(e.target.checked)} />
                Envoyer à {prenom} le mail « Ta commande a été expédiée » avec le lien de suivi</label>
            )}
            {!peutValider && <p className="bo-aide">Le numéro de suivi est obligatoire pour expédier.</p>}
          </>
        )}

        {vers === "livree" && <p>Le colis est bien arrivé chez {cmd.nom} ? Un mail lui demandant son avis partira automatiquement dans 5 jours.</p>}
        {vers === "annulee" && (
          <p>La commande sera annulée et ses pièces remises en stock. Aucun mail n&apos;est envoyé : préviens {prenom}
            {cmd.payee_le ? " et rembourse-la depuis Stripe (lien dans la fiche de la commande)." : "."}</p>
        )}
        {recule && <p className="bo-aide">Tu ramènes la commande à une étape précédente : aucun mail n&apos;est envoyé.</p>}

        {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
        <div className="admin-ligne">
          <button className={`bouton bouton-petit ${vers === "annulee" ? "bouton-danger" : "bouton-plein"}`} disabled={!peutValider || etat.envoi}>
            {etat.envoi ? "…" : titres[vers]}
          </button>
          <button type="button" className="bouton bouton-clair bouton-petit" onClick={onAnnuler}>Fermer</button>
        </div>
      </form>
    </Modale>
  );
}

const SUITE = { nouvelle: "à lancer en création", payee: "à lancer en création", preparation: "à expédier", expediee: "à marquer livrée" };

function CarteCommande({ c, onOuvrir, onGlisser }) {
  const lignes = c.lignes || [];
  return (
    <article className={`bo-kanban-carte ${c.statut}`} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(c.id)); e.dataTransfer.effectAllowed = "move"; onGlisser(c.id); }}
      onDragEnd={() => onGlisser(null)} onClick={() => onOuvrir(c.id)} tabIndex={0} onKeyDown={(e) => e.key === "Enter" && onOuvrir(c.id)}>
      {c.sur_mesure && <span className="sm-badge">SUR MESURE</span>}
      <div className="bo-kanban-carte-haut"><strong>{c.nom}</strong><span className="bo-gris">#{c.numero}</span></div>
      <p className="bo-gris">{villeDe(c)}</p>
      <ul>
        {lignes.slice(0, 3).map((l, i) => <li key={i}>{l.quantite}× {l.nom} <span className="bo-gris">· {l.taille}</span></li>)}
        {lignes.length > 3 && <li className="bo-gris">+ {lignes.length - 3} autre(s)</li>}
      </ul>
      {c.sur_mesure && <p className="sm-carte-mesures">H {c.sur_mesure.hauteur} · Poitrine {c.sur_mesure.poitrine}{c.sur_mesure.longueur ? ` · Long. ${c.sur_mesure.longueur}` : ""} cm{c.sur_mesure.precision ? ` · « ${c.sur_mesure.precision} »` : ""}</p>}
      {SUITE[c.statut] && <p className="bo-kanban-suite">→ {SUITE[c.statut]}</p>}
      <div className="bo-kanban-carte-bas">
        <Echeance c={c} />
        {c.statut === "nouvelle" && <span className="bo-gris">{dateCourte(c.created_at)}</span>}
        {c.statut === "expediee" && <span className="bo-gris">Suivi {c.numero_suivi}</span>}
        <strong>{euros(c.total)}</strong>
      </div>
    </article>
  );
}

// Fenêtre de commande : en-tête, frise des étapes, action principale, puis le détail en deux colonnes.
const FRISE = [["Reçue", "created_at", ["nouvelle", "attente_paiement"]], ["Payée", "payee_le", ["payee"]], ["En création", "preparation_le", ["preparation"]], ["Expédiée", "expediee_le", ["expediee"]], ["Livrée", "livree_le", ["livree"]]];

function ModaleCommande({ c, api, majCommande, demanderTransition, demanderRefus, ouvrirClient, nbCommandesClient, onFermer }) {
  const [note, setNote] = useState(c.note_atelier || "");
  const [erreur, setErreur] = useState("");
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onFermer();
    window.addEventListener("keydown", k);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", k); document.body.style.overflow = ""; };
  }, [onFermer]);
  const enregistrer = async (champs) => {
    setErreur("");
    const avant = Object.fromEntries(Object.keys(champs).map((k) => [k, c[k]]));
    majCommande(c.id, champs);
    try { await api("/api/admin/commandes", { methode: "PATCH", corps: { id: c.id, ...champs } }); }
    catch (e) { majCommande(c.id, avant); setErreur(e.message); }
  };
  const lien = c.numero_suivi && LIENS_SUIVI[c.transporteur]?.(c.numero_suivi);
  const annulee = ["annulee", "abandonnee"].includes(c.statut);
  const rangActuel = FRISE.findIndex(([, , st]) => st.includes(c.statut));
  const suivante = { nouvelle: ["preparation", "✂ Lancer la création"], payee: ["preparation", "✂ Lancer la création"], preparation: ["expediee", "📦 Expédier"], expediee: ["livree", "✓ Marquer comme livrée"] }[c.statut];
  const paye = c.mode_paiement === "stripe" || c.stripe_payment_intent;

  return (
    <div className="bo-modale-fond bo-cmd-fond" onClick={onFermer}>
      <div className="bo-cmd" role="dialog" aria-label={`Commande ${c.numero}`} onClick={(e) => e.stopPropagation()}>
        <header className="bo-cmd-entete">
          <div>
            <p className="bo-cmd-sur">Commande #{c.numero} · reçue le {dateHeure(c.created_at)}</p>
            <h2>{c.nom}</h2>
            <div className="bo-cmd-puces">
              <Badge ton={TON_STATUT[c.statut]}>{STATUTS[c.statut]}</Badge>
              <span className="bo-cmd-total">{euros(c.total)}</span>
              {c.payee_le && <span className="bo-gris">payée par carte</span>}
              {Number(c.rembourse_montant) > 0 && <Badge ton="neutre">Remboursée {euros(c.rembourse_montant)}</Badge>}
            </div>
          </div>
          <button className="bo-fermer" onClick={onFermer} aria-label="Fermer">×</button>
        </header>

        {!annulee && (
          <ol className="bo-frise">
            {FRISE.map(([l, champ], i) => (
              <li key={l} className={i < rangActuel ? "fait" : i === rangActuel ? "actuel" : ""}>
                <span className="bo-frise-point" aria-hidden="true">{i < rangActuel ? "✓" : i + 1}</span>
                <span className="bo-frise-nom">{l}</span>
                <span className="bo-frise-date">{c[champ] ? dateCourte(c[champ]) : ""}</span>
              </li>
            ))}
          </ol>
        )}
        {annulee && (
          <p className="bo-cmd-annulee">
            {c.statut === "abandonnee" ? "Paiement non abouti : la cliente a quitté la page de paiement." : `Commande annulée${c.annulee_le ? ` le ${dateHeure(c.annulee_le)}` : ""}${c.motif_annulation ? ` · ${c.motif_annulation}` : ""}.`}
            {c.mail_annulation_le && " La cliente a été prévenue par mail."}
          </p>
        )}

        <div className="bo-cmd-actions">
          {suivante && <button className="bouton bouton-plein" onClick={() => demanderTransition(c, suivante[0])}>{suivante[1]}</button>}
          {!annulee && <Echeance c={c} />}
          <span className="bo-cmd-espace" />
          <label className="bo-cmd-deplacer">
            <span className="bo-gris">Déplacer vers</span>
            <select value="" onChange={(e) => e.target.value && demanderTransition(c, e.target.value)}>
              <option value="">…</option>
              {ETAPES_DEPLACEMENT.filter(([id]) => id !== c.statut && id !== "annulee").map(([id, l]) => <option key={id} value={id}>{l}</option>)}
            </select>
          </label>
          {!annulee && <button className="bouton bouton-clair bouton-petit bo-cmd-refuser" onClick={() => demanderRefus(c, "refuser")}>Refuser</button>}
          <button className="bo-cmd-supprimer" onClick={() => demanderRefus(c, "supprimer")}>Supprimer</button>
        </div>
        {erreur && <p className="ess-erreur bo-cmd-erreur">{erreur}</p>}

        <div className="bo-cmd-corps">
          <div className="bo-cmd-col">
            <section className="bo-cmd-bloc">
              <h3>Articles</h3>
              <ul className="bo-cmd-articles">
                {(c.lignes || []).map((l, i) => (
                  <li key={i}>
                    <span><Link href={`/boutique/${l.slug}`} target="_blank" className="lien-souligne">{l.nom}</Link><span className="bo-gris bo-bloc">Taille {l.taille} · {l.quantite} pièce{l.quantite > 1 ? "s" : ""}</span></span>
                    <strong>{euros(l.prix_unitaire * l.quantite)}</strong>
                  </li>
                ))}
              </ul>
              {detailCommande(c).livraison > 0 && <p className="bo-cmd-somme bo-gris"><span>Livraison</span><span>{euros(detailCommande(c).livraison)}</span></p>}
              <p className="bo-cmd-somme"><span>Total, port inclus</span><strong>{euros(c.total)}</strong></p>
            </section>
            {c.message && <section className="bo-cmd-bloc"><h3>Son mot pour l&apos;atelier</h3><p className="bo-preformate bo-citation">{c.message}</p></section>}
            <section className="bo-cmd-bloc">
              <h3>Note interne</h3>
              <textarea className="bo-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)}
                onBlur={() => note !== (c.note_atelier || "") && enregistrer({ note_atelier: note })} placeholder="Tissu à commander, détail de broderie…" />
            </section>
          </div>

          <div className="bo-cmd-col">
            <section className="bo-cmd-bloc">
              <h3>Cliente</h3>
              <button className="bo-lien-client" onClick={() => ouvrirClient(cleClient(c))}>
                <strong>{c.nom}</strong><span>{nbCommandesClient > 1 ? `${nbCommandesClient} commandes · ` : ""}Sa fiche →</span>
              </button>
              <p><a href={`mailto:${c.email}?subject=${encodeURIComponent(`Votre commande n° ${c.numero}`)}`} className="lien-souligne">{c.email}</a></p>
              {c.telephone && <p><a href={`tel:${c.telephone}`}>{c.telephone}</a></p>}
              <p className="bo-preformate bo-gris">{c.adresse}</p>
            </section>

            {paye && (
              <section className="bo-cmd-bloc">
                <h3>Paiement</h3>
                {c.payee_le ? <p>Carte bancaire (Stripe), le {dateHeure(c.payee_le)}</p> : <p className="bo-gris">En attente du paiement sur Stripe.</p>}
                {Number(c.rembourse_montant) > 0 && <p>Remboursé : <strong>{euros(c.rembourse_montant)}</strong>{c.rembourse_le ? ` le ${dateHeure(c.rembourse_le)}` : ""}</p>}
                {c.stripe_payment_intent && (
                  <p><a className="lien-souligne" target="_blank" rel="noreferrer"
                    href={`https://dashboard.stripe.com/${String(c.stripe_session_id || "").startsWith("cs_test_") ? "test/" : ""}payments/${c.stripe_payment_intent}`}>Voir dans Stripe ↗</a></p>
                )}
              </section>
            )}

            {!annulee && (
              <section className="bo-cmd-bloc">
                <h3>Délais</h3>
                <div className="bo-grille-2">
                  <label className="bo-champ">Fin de couture<input type="date" value={c.date_echeance || ""} onChange={(e) => e.target.value && enregistrer({ date_echeance: e.target.value })} /></label>
                  <label className="bo-champ">Livraison prévue<input type="date" value={c.date_livraison_prevue || ""} onChange={(e) => e.target.value && enregistrer({ date_livraison_prevue: e.target.value })} /></label>
                </div>
                {c.numero_suivi && (
                  <p>Suivi {TRANSPORTEURS.find(([id]) => id === c.transporteur)?.[1] || ""} : {lien ? <a href={lien} target="_blank" rel="noreferrer" className="lien-souligne">{c.numero_suivi} ↗</a> : <strong>{c.numero_suivi}</strong>}</p>
                )}
              </section>
            )}

            <details className="bo-cmd-bloc bo-cmd-histo">
              <summary><h3>Mails envoyés</h3></summary>
              <ul>
                {[["« En création »", c.mail_preparation_le], ["Expédition", c.mail_expedition_le], ["Demande d'avis", c.avis_envoye_le], ["Annulation", c.mail_annulation_le]]
                  .map(([l, d]) => <li key={l}><span>{l}</span><span className="bo-gris">{d ? dateHeure(d) : "—"}</span></li>)}
              </ul>
            </details>
          </div>
        </div>
      </div>
    </div>
  );
}

// Refuser ou supprimer une commande : mail à la cliente et remboursement Stripe proposés.
const MOTIFS = ["Pièce ou tissu indisponible", "Taille impossible à réaliser", "Délai impossible à tenir", "Demande de la cliente", "Autre raison"];
function messageRefus(c, motif) {
  const prenom = c.prenom || String(c.nom || "").split(" ")[0];
  const raison = {
    "Pièce ou tissu indisponible": "le tissu nécessaire à votre pièce n'est malheureusement plus disponible",
    "Taille impossible à réaliser": "je ne suis malheureusement pas en mesure de réaliser cette pièce dans la taille demandée",
    "Délai impossible à tenir": "je ne pourrai malheureusement pas tenir le délai de fabrication de votre commande",
    "Demande de la cliente": "comme vous me l'avez demandé, votre commande est annulée",
  }[motif];
  return `Bonjour ${prenom},\n\n${raison ? `Je suis désolée : ${raison}. ` : ""}Je dois donc annuler votre commande n° ${c.numero}.\n\nSi vous le souhaitez, je serai ravie de vous proposer une autre pièce ou une autre couleur : il suffit de répondre à ce mail.\n\nBelle journée,\nAubatifé`;
}

function ModaleRefus({ cmd, action, api, onFait, onAnnuler }) {
  const supprimer = action === "supprimer";
  const dejaAnnulee = ["annulee", "abandonnee"].includes(cmd.statut);
  const [motif, setMotif] = useState(MOTIFS[0]);
  const [message, setMessage] = useState(() => messageRefus(cmd, MOTIFS[0]));
  const [messageTouche, setMessageTouche] = useState(false);
  const [envoyerMail, setEnvoyerMail] = useState(!dejaAnnulee);
  const [paiement, setPaiement] = useState(cmd.stripe_payment_intent ? "chargement" : null);
  const [rembourser, setRembourser] = useState(false);
  const [montant, setMontant] = useState("");
  const [etat, setEtat] = useState({ envoi: false, erreur: "" });

  useEffect(() => {
    if (!cmd.stripe_payment_intent) return;
    api(`/api/admin/commandes/paiement?id=${cmd.id}`).then((r) => {
      setPaiement(r.paiement);
      if (r.paiement?.restant > 0) { setRembourser(true); setMontant(String(r.paiement.restant).replace(".", ",")); }
    }).catch((e) => setPaiement({ erreur: e.message }));
  }, [api, cmd.id, cmd.stripe_payment_intent]);
  useEffect(() => { if (!messageTouche) setMessage(messageRefus(cmd, motif)); }, [motif, messageTouche, cmd]);

  const somme = Number(String(montant).replace(",", ".")) || 0;
  const restant = paiement && typeof paiement === "object" && !paiement.erreur ? paiement.restant : 0;
  const montantFaux = rembourser && (somme <= 0 || somme > restant);
  const resume = [supprimer ? "Supprimer" : "Refuser", rembourser && somme > 0 ? `rembourser ${euros(somme)}` : null, envoyerMail ? "envoyer le mail" : null].filter(Boolean);
  const libelle = resume.length > 1 ? `${resume.slice(0, -1).join(", ")} et ${resume.at(-1)}` : resume[0];

  async function valider(e) {
    e.preventDefault();
    if (montantFaux || paiement === "chargement") return;
    setEtat({ envoi: true, erreur: "" });
    try {
      const r = await api("/api/admin/commandes/annuler", { methode: "POST", corps: { id: cmd.id, action, motif, message, envoyerMail, rembourser: rembourser ? somme : 0 } });
      onFait(r);
    } catch (err) { setEtat({ envoi: false, erreur: err.message }); }
  }

  return (
    <Modale titre={`${supprimer ? "Supprimer" : "Refuser"} la commande #${cmd.numero}`} onFermer={onAnnuler}>
      <form className="bo-modale-corps bo-refus" onSubmit={valider}>
        <p className="bo-gris">{cmd.nom} · {euros(cmd.total)} · {STATUTS[cmd.statut]}</p>
        {supprimer
          ? <p className="bo-avertissement">La commande disparaîtra définitivement de l&apos;admin et des statistiques. {dejaAnnulee ? "" : "Ses pièces reviennent en stock."}</p>
          : <p>La commande passe en « Annulée » et reste visible dans la liste. Ses pièces reviennent en stock.</p>}

        {paiement && (
          <div className="bo-refus-paiement">
            {paiement === "chargement" ? <p className="bo-gris">Lecture du paiement Stripe…</p>
              : paiement.erreur ? <p className="ess-erreur">{paiement.erreur}</p>
              : (
                <>
                  <p><strong>{euros(paiement.paye)}</strong> payés par carte{paiement.rembourse > 0 ? `, dont ${euros(paiement.rembourse)} déjà remboursés` : ""}.</p>
                  {paiement.restant > 0 ? (
                    <>
                      <label className="bo-coche"><input type="checkbox" checked={rembourser} onChange={(e) => setRembourser(e.target.checked)} /> Rembourser la cliente par Stripe</label>
                      {rembourser && (
                        <label className="bo-champ bo-refus-montant">Montant à rembourser (au plus {euros(paiement.restant)})
                          <span><input inputMode="decimal" value={montant} onChange={(e) => setMontant(e.target.value)} /> €</span>
                        </label>
                      )}
                      {montantFaux && <p className="bo-aide">Le montant doit être entre 0 et {euros(paiement.restant)}.</p>}
                    </>
                  ) : <p className="bo-gris">Tout est déjà remboursé.</p>}
                </>
              )}
          </div>
        )}

        {!supprimer && (
          <label className="bo-champ">Raison
            <select value={motif} onChange={(e) => setMotif(e.target.value)}>{MOTIFS.map((m) => <option key={m}>{m}</option>)}</select>
          </label>
        )}
        <label className="bo-coche"><input type="checkbox" checked={envoyerMail} onChange={(e) => setEnvoyerMail(e.target.checked)} /> Prévenir la cliente par mail ({cmd.email})</label>
        {envoyerMail && (
          <label className="bo-champ">Message
            <textarea rows={9} value={message} onChange={(e) => { setMessage(e.target.value); setMessageTouche(true); }} />
            {rembourser && somme > 0 && <span className="bo-aide">Une phrase sur le remboursement de {euros(somme)} est ajoutée sous votre message.</span>}
          </label>
        )}

        {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
        <div className="admin-ligne">
          <button className="bouton bouton-danger bouton-petit" disabled={etat.envoi || montantFaux || paiement === "chargement"}>{etat.envoi ? "…" : libelle}</button>
          <button type="button" className="bouton bouton-clair bouton-petit" onClick={onAnnuler}>Annuler</button>
        </div>
      </form>
    </Modale>
  );
}

function Commandes({ commandes, api, majCommande, retirerCommande, ouverte, setOuverte, ouvrirClient }) {
  const [vue, setVue] = useState("kanban");
  const [recherche, setRecherche] = useState("");
  const [glisse, setGlisse] = useState(null);
  const [survol, setSurvol] = useState(null);
  const [transition, setTransition] = useState(null);
  const [refus, setRefus] = useState(null);
  const [info, setInfo] = useState("");

  const q = recherche.trim().toLowerCase();
  const liste = commandes.filter((c) => !q || `${c.numero} ${c.nom} ${c.email} ${c.ville || ""} ${c.adresse || ""}`.toLowerCase().includes(q));
  const c = commandes.find((x) => x.id === ouverte);
  // Paiements Stripe commencés puis abandonnés : le numéro est pris, mais rien n'a été payé
  const abandons = liste.filter((x) => x.statut === "abandonnee");
  const aCommandeDepuis = (x) => commandes.some((y) => cleClient(y) === cleClient(x) && estValidee(y) && new Date(y.created_at) > new Date(x.created_at));
  const lienRelance = (x) => {
    const prenom = x.prenom || String(x.nom || "").split(" ")[0];
    const pieces = (x.lignes || []).map((l) => `${l.nom} (taille ${l.taille})`).join(", ");
    const corps = `Bonjour ${prenom},\n\nJ'ai vu que vous aviez commencé une commande sur aubatife.fr${pieces ? ` : ${pieces}` : ""}, sans aller jusqu'au paiement. Avez-vous rencontré un souci ? Je suis là si vous avez une question sur une taille ou un délai.\n\nBelle journée,\nAubatifé`;
    return `mailto:${x.email}?subject=${encodeURIComponent("Votre panier Aubatifé")}&body=${encodeURIComponent(corps)}`;
  };
  const parClient = useMemo(() => {
    const n = {};
    for (const x of commandes) n[cleClient(x)] = (n[cleClient(x)] || 0) + 1;
    return n;
  }, [commandes]);

  const demanderTransition = (cmd, vers) => cmd.statut !== vers && (vers === "annulee" ? setRefus({ cmd, action: "refuser" }) : setTransition({ cmd, vers }));
  const deposer = (vers) => (e) => {
    e.preventDefault(); setSurvol(null);
    const cmd = commandes.find((x) => String(x.id) === e.dataTransfer.getData("text/plain"));
    if (cmd) demanderTransition(cmd, vers);
  };
  // Tri : échéance la plus proche d'abord en réalisation, les plus récentes ailleurs
  const trier = (col, xs) => ["payee", "preparation"].includes(col)
    ? [...xs].sort((a, b) => String(a.date_echeance).localeCompare(String(b.date_echeance)))
    : xs;

  return (
    <>
      <div className="bo-titre">
        <h1>Commandes</h1>
        <div className="admin-ligne">
          <input className="bo-recherche" placeholder="N°, nom, ville…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
          <Onglets valeur={vue} onChange={setVue} options={[["kanban", "Tableau"], ["liste", "Liste"], ["abandons", "Paniers abandonnés", abandons.length]]} />
        </div>
      </div>
      {info && <p className="bo-info" onClick={() => setInfo("")}>{info}</p>}

      {vue === "abandons" ? (
        <div className="bo-carte bo-sans-marge">
          <p className="bo-aide" style={{ padding: "0.8rem 1rem 0" }}>La cliente a ouvert la page de paiement Stripe puis l&apos;a quittée sans payer. Le numéro de commande est utilisé, mais aucune pièce n&apos;est à coudre.</p>
          <div className="bo-defile">
            <table className="bo-table">
              <thead><tr><th>Commande</th><th>Date</th><th>Cliente</th><th>Panier</th><th className="droite">Total</th><th></th></tr></thead>
              <tbody>
                {abandons.map((x) => (
                  <tr key={x.id} className="cliquable" onClick={() => setOuverte(x.id)}>
                    <td><strong>#{x.numero}</strong></td>
                    <td>{dateHeure(x.created_at)}</td>
                    <td>{x.nom}<span className="bo-gris bo-bloc">{x.email}</span></td>
                    <td>{(x.lignes || []).map((l) => `${l.quantite}× ${l.nom} · ${l.taille}`).join(", ") || "—"}</td>
                    <td className="droite">{euros(x.total)}</td>
                    <td onClick={(e) => e.stopPropagation()}>
                      {aCommandeDepuis(x)
                        ? <Badge ton="ok">A commandé depuis</Badge>
                        : x.email ? <a className="bouton bouton-clair bouton-petit" href={lienRelance(x)}>Relancer ✉</a> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!abandons.length && <p className="bo-vide">Aucun panier abandonné.</p>}
          </div>
        </div>
      ) : vue === "kanban" ? (
        <div className="bo-kanban">
          {COLONNES.filter(([id]) => id !== "nouvelle" || liste.some((x) => x.statut === "nouvelle")).map(([id, titre, aide]) => {
            const cartes = trier(id, liste.filter((x) => x.statut === id));
            const somme = cartes.reduce((s, x) => s + Number(x.total), 0);
            return (
              <section key={id} className={`bo-kanban-col col-${id} ${survol === id ? "survol" : ""} ${glisse ? "en-glisse" : ""}`}
                onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (survol !== id) setSurvol(id); }}
                onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setSurvol(null)}
                onDrop={deposer(id)}>
                <header>
                  <h2>{titre}<span className="bo-compte">{cartes.length}</span></h2>
                  {aide && <p className="bo-gris">{aide}</p>}
                  {cartes.length > 0 && <p className="bo-kanban-somme">{euros(somme)}</p>}
                </header>
                <div className="bo-kanban-cartes">
                  {cartes.map((x) => <CarteCommande key={x.id} c={x} onOuvrir={setOuverte} onGlisser={setGlisse} />)}
                  {!cartes.length && <p className="bo-kanban-vide">Glisse une commande ici</p>}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="bo-carte bo-sans-marge">
          <div className="bo-defile">
            <table className="bo-table">
              <thead><tr><th>Commande</th><th>Date</th><th>Cliente</th><th>Articles</th><th>Échéance</th><th>Étape</th><th className="droite">Total</th></tr></thead>
              <tbody>
                {liste.map((x) => (
                  <tr key={x.id} className="cliquable" onClick={() => setOuverte(x.id)}>
                    <td><strong>#{x.numero}</strong></td>
                    <td>{dateHeure(x.created_at)}</td>
                    <td>{x.nom}<span className="bo-gris bo-bloc">{villeDe(x)}</span></td>
                    <td>{nbArticles(x)}</td>
                    <td>{["payee", "preparation"].includes(x.statut) ? <Echeance c={x} /> : <span className="bo-gris">—</span>}</td>
                    <td><Badge ton={TON_STATUT[x.statut]}>{STATUTS[x.statut]}</Badge></td>
                    <td className="droite">{euros(x.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!liste.length && <p className="bo-vide">{commandes.length ? "Aucune commande ne correspond." : "Pas encore de commande. Elles apparaîtront ici dès la première."}</p>}
          </div>
        </div>
      )}

      {c && (
        <ModaleCommande key={c.id} c={c} api={api} majCommande={majCommande} demanderTransition={demanderTransition}
          demanderRefus={(cmd, action) => setRefus({ cmd, action })} onFermer={() => setOuverte(null)}
          ouvrirClient={ouvrirClient} nbCommandesClient={parClient[cleClient(c)] || 1} />
      )}

      {refus && (
        <ModaleRefus {...refus} api={api} onAnnuler={() => setRefus(null)}
          onFait={(r) => {
            const { cmd } = refus;
            setRefus(null);
            if (r.supprimee) { setOuverte(null); retirerCommande(cmd.id); } else majCommande(cmd.id, r.commande);
            const bouts = [r.supprimee ? `#${cmd.numero} supprimée` : `#${cmd.numero} refusée`,
              r.rembourse ? `${euros(r.rembourse)} remboursés` : null,
              r.mail === "envoye" ? `mail envoyé à ${cmd.email}` : r.mail === "echec" ? "le mail n'a pas pu partir, prévenez la cliente à la main" : null];
            setInfo(bouts.filter(Boolean).join(" · "));
          }} />
      )}

      {transition && (
        <ModaleTransition {...transition} api={api} onAnnuler={() => setTransition(null)}
          onFait={(cmd, mail) => {
            majCommande(cmd.id, cmd);
            setTransition(null);
            setInfo(mail === "envoye" ? `#${cmd.numero} → ${STATUTS[cmd.statut]} : le mail est parti chez ${cmd.email}.`
              : mail === "echec" ? `#${cmd.numero} → ${STATUTS[cmd.statut]}, mais le mail n'a pas pu partir. Préviens la cliente à la main.`
              : cmd.statut === "livree" ? `#${cmd.numero} est livrée : le mail d'avis partira dans 5 jours.`
              : `#${cmd.numero} → ${STATUTS[cmd.statut]}`);
          }} />
      )}
    </>
  );
}

/* ---------------- Clients ---------------- */

// Une fiche par adresse e-mail : comptes et commandes passées sans compte
function construireClients(clients, commandes, messages) {
  const map = new Map();
  for (const k of clients) map.set(k.email, { email: k.email, compte: k, commandes: [], messages: [] });
  for (const c of commandes) {
    const cle = cleClient(c);
    if (!map.has(cle)) map.set(cle, { email: cle, compte: null, commandes: [], messages: [] });
    map.get(cle).commandes.push(c);
  }
  for (const m of messages) map.get(String(m.email).toLowerCase())?.messages.push(m);
  return [...map.values()].map((x) => {
    const derniere = x.commandes[0];
    const validees = x.commandes.filter(estValidee);
    return {
      ...x,
      nom: x.compte?.prenom || x.compte?.nom ? `${x.compte.prenom || ""} ${x.compte.nom || ""}`.trim() : derniere?.nom || x.email,
      ville: x.compte?.ville ? `${x.compte.code_postal || ""} ${x.compte.ville}` : derniere ? villeDe(derniere) : "",
      telephone: x.compte?.telephone || derniere?.telephone || "",
      ca: validees.reduce((s, c) => s + Number(c.total), 0),
      nbValidees: validees.length,
      enAttente: x.commandes.filter((c) => c.statut === "nouvelle").length,
      derniere: derniere?.created_at || x.compte?.created_at,
    };
  }).sort((a, b) => String(b.derniere).localeCompare(String(a.derniere)));
}

function EtatCompte({ compte }) {
  if (!compte) return <Badge>Sans compte</Badge>;
  if (!compte.actif) return <Badge ton="danger">{compte.desactive_par === "client" ? "Désactivé par la cliente" : "Désactivé par l'atelier"}</Badge>;
  if (compte.compte_active) return <Badge ton="ok">Compte activé</Badge>;
  return <Badge ton="alerte">Pas encore activé</Badge>;
}

function FicheClient({ x, api, majClient, ouvrirCommande }) {
  const k = x.compte;
  const [erreur, setErreur] = useState("");
  const produits = {};
  for (const c of x.commandes.filter((c) => !["annulee", "attente_paiement", "abandonnee", "sur_mesure_a_valider", "sur_mesure_precision", "sur_mesure_refusee"].includes(c.statut))) for (const l of c.lignes || []) {
    const p = (produits[`${l.nom} · ${l.taille}`] ||= { quantite: 0 });
    p.quantite += l.quantite;
  }
  const basculer = async () => {
    setErreur("");
    try { const r = await api("/api/admin/clients", { methode: "PATCH", corps: { id: k.id, actif: !k.actif } }); majClient(k.id, r.client); }
    catch (e) { setErreur(e.message); }
  };
  return (
    <>
      <div className="bo-fiche-entete"><EtatCompte compte={k} />{k?.desactive_le && <span className="bo-gris">le {dateCourte(k.desactive_le)}</span>}</div>
      <div className="bo-kpis bo-kpis-petits">
        <div className="bo-carte bo-kpi"><span>Chiffre d&apos;affaires</span><strong>{euros(x.ca)}</strong></div>
        <div className="bo-carte bo-kpi"><span>Commandes validées</span><strong>{x.nbValidees}</strong></div>
        <div className="bo-carte bo-kpi"><span>Panier moyen</span><strong>{x.nbValidees ? euros(x.ca / x.nbValidees) : "—"}</strong></div>
        <div className="bo-carte bo-kpi"><span>Demandes en attente</span><strong>{x.enAttente}</strong></div>
      </div>

      <section className="bo-section">
        <h3>Coordonnées</h3>
        <p><a href={`mailto:${x.email}`} className="lien-souligne">{x.email}</a></p>
        {x.telephone && <p><a href={`tel:${x.telephone}`}>{x.telephone}</a></p>}
        {k?.adresse_rue ? <p className="bo-preformate">{[k.adresse_rue, k.adresse_complement, `${k.code_postal || ""} ${k.ville || ""}`].filter(Boolean).join("\n")}</p>
          : x.commandes[0] && <p className="bo-preformate">{x.commandes[0].adresse}</p>}
        {k && <p className="bo-gris">Client·e depuis le {dateCourte(k.created_at)}{k.derniere_connexion ? ` · dernière connexion le ${dateCourte(k.derniere_connexion)}` : ""}</p>}
      </section>

      <section className="bo-section">
        <h3>Commandes ({x.commandes.length})</h3>
        <table className="bo-table">
          <tbody>
            {x.commandes.map((c) => (
              <tr key={c.id} className="cliquable" onClick={() => ouvrirCommande(c.id)}>
                <td><strong>#{c.numero}</strong><span className="bo-gris bo-bloc">{dateCourte(c.created_at)}</span></td>
                <td>{nbArticles(c)} pièce(s){c.message && <span className="bo-gris bo-bloc">💬 {c.message.slice(0, 60)}{c.message.length > 60 ? "…" : ""}</span>}</td>
                <td><Badge ton={TON_STATUT[c.statut]}>{STATUTS[c.statut]}</Badge></td>
                <td className="droite">{euros(c.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {Object.keys(produits).length > 0 && (
        <section className="bo-section">
          <h3>Pièces demandées</h3>
          {Object.entries(produits).map(([nom, { quantite }]) => <p key={nom}>{quantite}× {nom}</p>)}
        </section>
      )}

      {x.messages.length > 0 && (
        <section className="bo-section">
          <h3>Messages ({x.messages.length})</h3>
          {x.messages.map((m) => <p key={m.id} className="bo-preformate bo-citation"><strong>{m.sujet || "Message"}</strong> · {dateCourte(m.created_at)}{"\n"}{m.message}</p>)}
        </section>
      )}

      {k && (
        <section className="bo-section">
          <h3>Compte</h3>
          <p className="bo-gris">{k.actif ? "Désactiver le compte bloque la connexion à l'espace client, sans rien effacer." : "Réactiver permet à nouveau la connexion à l'espace client."}</p>
          {erreur && <p className="ess-erreur">{erreur}</p>}
          <button className="bouton bouton-clair bouton-petit" onClick={basculer}>{k.actif ? "Désactiver le compte" : "Réactiver le compte"}</button>
        </section>
      )}
    </>
  );
}

function Clients({ clients, commandes, messages, api, majClient, ouvert, setOuvert, ouvrirCommande }) {
  const [recherche, setRecherche] = useState("");
  const tous = useMemo(() => construireClients(clients, commandes, messages), [clients, commandes, messages]);
  const q = recherche.trim().toLowerCase();
  const liste = tous.filter((x) => !q || `${x.nom} ${x.email} ${x.ville} ${x.telephone}`.toLowerCase().includes(q));
  const x = tous.find((y) => y.email === ouvert);
  return (
    <>
      <div className="bo-titre">
        <h1>Clients</h1>
        <input className="bo-recherche" placeholder="Nom, e-mail, ville…" value={recherche} onChange={(e) => setRecherche(e.target.value)} />
      </div>
      <div className="bo-carte bo-sans-marge">
        <div className="bo-defile">
          <table className="bo-table">
            <thead><tr><th>Client·e</th><th>Ville</th><th className="droite">Commandes</th><th className="droite">Chiffre d&apos;affaires</th><th>Dernière demande</th><th>Compte</th></tr></thead>
            <tbody>
              {liste.map((y) => (
                <tr key={y.email} className="cliquable" onClick={() => setOuvert(y.email)}>
                  <td><strong>{y.nom}</strong><span className="bo-gris bo-bloc">{y.email}</span></td>
                  <td>{y.ville || "—"}</td>
                  <td className="droite">{y.commandes.length}{y.enAttente > 0 && <span className="bo-gris bo-bloc">{y.enAttente} en attente</span>}</td>
                  <td className="droite">{euros(y.ca)}</td>
                  <td>{y.derniere ? dateCourte(y.derniere) : "—"}</td>
                  <td><EtatCompte compte={y.compte} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!liste.length && <p className="bo-vide">{tous.length ? "Aucun client ne correspond." : "Pas encore de client."}</p>}
        </div>
      </div>
      {x && (
        <Tiroir titre={x.nom} sousTitre={x.email} onFermer={() => setOuvert(null)}>
          <FicheClient key={x.email} x={x} api={api} majClient={majClient} ouvrirCommande={ouvrirCommande} />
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
            <a className="bouton bouton-plein bouton-petit" href={`mailto:${m.email}?subject=${encodeURIComponent("Re : " + (m.sujet || "ton message"))}`}>Répondre par e-mail</a>
            <button className="bouton bouton-clair bouton-petit" onClick={() => marquer(m, !m.traite)}>{m.traite ? "Marquer non traité" : "Marquer traité"}</button>
          </div>
        </Tiroir>
      )}
    </>
  );
}

/* ---------------- Statistiques : paniers et lettre de l'atelier ---------------- */

function Statistiques({ api, produits, commandes }) {
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState("");
  const [periode, setPeriode] = useState("30");
  useEffect(() => { api("/api/admin/statistiques").then(setD).catch((e) => setErreur(e.message)); }, [api]);
  if (erreur) return <p className="ess-erreur">{erreur}</p>;
  if (!d) return <p className="bo-gris">Chargement…</p>;

  const depuis = Date.now() - Number(periode) * 864e5;
  const ajouts = d.ajouts.filter((a) => new Date(a.created_at).getTime() >= depuis);
  const visiteurs = new Set(ajouts.map((a) => a.visiteur || a.client_id).filter(Boolean)).size;
  const demandes = commandes.filter((c) => new Date(c.created_at).getTime() >= depuis).length;
  const parProduit = {};
  for (const a of ajouts) {
    const x = (parProduit[a.slug] ||= { slug: a.slug, fois: 0, pieces: 0, tailles: {} });
    x.fois += 1; x.pieces += a.quantite;
    if (a.taille) x.tailles[a.taille] = (x.tailles[a.taille] || 0) + a.quantite;
  }
  const classement = Object.values(parProduit).sort((a, b) => b.pieces - a.pieces).slice(0, 10);
  const produit = (slug) => produits.find((p) => p.slug === slug);
  const abonnes = d.abonnes.filter((a) => a.abonne);
  const SOURCES = { pied_de_page: "Bas de page", inscription: "Inscription", espace_client: "Espace client", commande: "Commande" };
  const quand = (t) => new Date(t).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

  return (
    <>
      <div className="bo-titre">
        <h1>Statistiques</h1>
        <select className="bo-select" value={periode} onChange={(e) => setPeriode(e.target.value)}>
          {[["7", "7 derniers jours"], ["30", "30 derniers jours"], ["90", "90 derniers jours"]].map(([id, l]) => <option key={id} value={id}>{l}</option>)}
        </select>
      </div>
      <div className="bo-kpis">
        <div className="bo-carte bo-kpi"><span>Ajouts au panier</span><strong>{ajouts.length}</strong></div>
        <div className="bo-carte bo-kpi"><span>Visiteurs ayant ajouté</span><strong>{visiteurs}</strong></div>
        <div className="bo-carte bo-kpi"><span>Demandes de commande</span><strong>{demandes}</strong></div>
        <div className="bo-carte bo-kpi"><span>Abonné·es à la lettre</span><strong>{abonnes.length}</strong></div>
      </div>
      <p className="bo-gris" style={{ margin: "0 0 0.9rem" }}>
        {visiteurs ? `${Math.round((demandes / visiteurs) * 100)} % des visiteurs qui ont rempli un panier ont envoyé une demande de commande.` : "Les ajouts au panier sont comptés depuis le 9 décembre 2026."}
      </p>
      <div className="bo-deux">
        <section className="bo-carte">
          <h2>Pièces les plus ajoutées</h2>
          {classement.length ? (
            <table className="bo-table">
              <thead><tr><th>Produit</th><th>Tailles</th><th className="droite">Pièces</th></tr></thead>
              <tbody>
                {classement.map((x) => {
                  const p = produit(x.slug);
                  return (
                    <tr key={x.slug}>
                      <td>{p ? <div className="bo-produit"><Vignette p={p} /><span><strong>{p.nom}</strong><span className="bo-gris">{p.couleur_label}</span></span></div> : x.slug}</td>
                      <td className="bo-gris">{Object.entries(x.tailles).map(([t, n]) => `${t} (${n})`).join(", ")}</td>
                      <td className="droite">{x.pieces}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <p className="bo-vide">Aucun ajout au panier sur la période.</p>}
        </section>
        <section className="bo-carte">
          <h2>Derniers ajouts</h2>
          {ajouts.length ? (
            <table className="bo-table">
              <thead><tr><th>Quand</th><th>Pièce</th><th className="droite">Qté</th></tr></thead>
              <tbody>
                {ajouts.slice(0, 15).map((a, i) => {
                  const p = produit(a.slug);
                  return (
                    <tr key={i}>
                      <td className="bo-gris">{quand(a.created_at)}</td>
                      <td>{p ? `${p.nom} · ${p.couleur_label}` : a.slug}{a.taille ? ` · ${a.taille}` : ""}{a.source === "look" ? " (look)" : ""}{a.client_id ? " ☺" : ""}</td>
                      <td className="droite">{a.quantite}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : <p className="bo-vide">Rien pour l&apos;instant.</p>}
        </section>
      </div>
      <section className="bo-carte" style={{ marginTop: "0.9rem" }}>
        <h2>La lettre de l&apos;atelier · {abonnes.length} abonné·e{abonnes.length > 1 ? "s" : ""}</h2>
        {d.abonnes.length ? (
          <table className="bo-table">
            <thead><tr><th>E-mail</th><th>Prénom</th><th>Inscrit·e via</th><th>Depuis le</th><th>État</th></tr></thead>
            <tbody>
              {d.abonnes.map((a) => (
                <tr key={a.email}>
                  <td>{a.email}</td><td>{a.prenom || "—"}</td><td className="bo-gris">{SOURCES[a.source] || a.source}</td>
                  <td className="bo-gris">{new Date(a.abonne_le).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}</td>
                  <td>{a.abonne ? "Abonné·e" : <span className="bo-gris">Désinscrit·e</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : <p className="bo-vide">Pas encore d&apos;abonné·e.</p>}
        <p className="bo-gris" style={{ marginTop: "0.8rem" }}>Les abonné·es sont aussi copié·es dans Brevo (liste n° 2) : c&apos;est là que tu écris et envoies la lettre.</p>
      </section>
    </>
  );
}

/* ---------------- Page ---------------- */

const MENU = [
  ["tableau", "Tableau de bord", "✶"],
  ["accueil", "Vue d'ensemble", "◧"],
  ["commandes", "Commandes", "▤"],
  ["sur-mesure", "Sur mesure", "✂"],
  ["clients", "Clients", "☺"],
  ["produits", "Produits", "◈"],
  ["messages", "Messages", "✉"],
  ["statistiques", "Statistiques", "▥"],
  ["looks", "Looks", "◎"],
];

function Back({ api, deconnecter }) {
  const [testSlack, setTestSlack] = useState("");
  const [section, setSection] = useState("tableau");
  const [donnees, setDonnees] = useState(null);
  const [erreur, setErreur] = useState("");
  const [produitOuvert, setProduitOuvert] = useState(null);
  const [commandeOuverte, setCommandeOuverte] = useState(null);
  const [clientOuvert, setClientOuvert] = useState(null);
  const [menuMobile, setMenuMobile] = useState(false);

  // Clic sur une notification : /admin?section=commandes ouvre la bonne rubrique
  useEffect(() => {
    const voulue = new URLSearchParams(window.location.search).get("section");
    if (!MENU.some(([id]) => id === voulue)) return;
    setSection(voulue);
    window.history.replaceState(null, "", "/admin");
  }, []);

  const charger = useCallback(async () => {
    try {
      const [p, c, m, k] = await Promise.all([
        api("/api/admin/produits"),
        api("/api/admin/commandes").catch(() => ({ commandes: [] })),
        api("/api/admin/messages").catch(() => ({ messages: [] })),
        api("/api/admin/clients").catch(() => ({ clients: [] })),
      ]);
      setDonnees({ produits: p.produits, categories: p.categories, commandes: c.commandes, messages: m.messages, clients: k.clients });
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
  const ouvrirClient = (email) => { setCommandeOuverte(null); setSection("clients"); setClientOuvert(email); };
  const ouvrirCommande = (id) => { setClientOuvert(null); setSection("commandes"); setCommandeOuverte(id); };

  const p = donnees?.produits.find((x) => x.slug === produitOuvert);
  // Une commande non payée n'en est pas une : seules les commandes payées sont comptées hors « Sur mesure »
  const payees = donnees ? donnees.commandes.filter(estValidee) : [];
  const badges = donnees ? {
    commandes: payees.filter((c) => c.statut !== "livree").length,
    messages: donnees.messages.filter((m) => !m.traite).length,
    "sur-mesure": donnees.commandes.filter((c) => c.sur_mesure && ["sur_mesure_a_valider", "sur_mesure_precision", "attente_paiement"].includes(c.statut)).length,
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
          <Notifications api={api} />
          <button onClick={async () => {
            setTestSlack("Envoi…");
            try { await api("/api/admin/test-slack", { methode: "POST" }); setTestSlack("✓ Un message test envoyé dans chacun des 3 canaux"); }
            catch (e) { setTestSlack(`Slack : ${e.message}`); }
          }}>Tester Slack</button>
          {testSlack && <span className="bo-gris">{testSlack}</span>}
          <button onClick={() => deconnecter()}>Se déconnecter</button>
        </div>
      </aside>

      <main className="bo-contenu">
        {erreur ? <p className="ess-erreur">{erreur}</p> : !donnees ? <p className="bo-gris">Chargement…</p> : (
          <>
            {section === "tableau" && <TableauDeBord api={api} produits={donnees.produits} commandes={payees} ouvrirCommande={ouvrirCommande} aller={aller} vignette={(pr) => <Vignette p={pr} />} />}
            {section === "accueil" && <VueEnsemble {...donnees} commandes={payees} aller={aller} ouvrirProduit={ouvrirProduit} ouvrirCommande={ouvrirCommande} />}
            {section === "produits" && <TableProduits {...donnees} api={api} majProduit={majProduit} ouvrir={setProduitOuvert} />}
            {section === "commandes" && <Commandes commandes={payees} api={api} majCommande={(id, v) => majListe("commandes", id, "id")(v)}
              retirerCommande={(id) => setDonnees((d) => ({ ...d, commandes: d.commandes.filter((x) => x.id !== id) }))}
              ouverte={commandeOuverte} setOuverte={setCommandeOuverte} ouvrirClient={ouvrirClient} />}
            {section === "sur-mesure" && <SurMesure commandes={donnees.commandes} api={api} majCommande={(id, v) => majListe("commandes", id, "id")(v)} ouvrirCommande={ouvrirCommande} />}
            {section === "clients" && <Clients clients={donnees.clients} commandes={payees} messages={donnees.messages} api={api}
              majClient={(id, v) => majListe("clients", id, "id")(v)} ouvert={clientOuvert} setOuvert={setClientOuvert} ouvrirCommande={ouvrirCommande} />}
            {section === "messages" && <Messages messages={donnees.messages} api={api} majMessage={(id, v) => majListe("messages", id, "id")(v)} />}
            {section === "statistiques" && <Statistiques api={api} produits={donnees.produits} commandes={payees} />}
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
