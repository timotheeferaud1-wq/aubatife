"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ajouterAuPanier } from "@/lib/panier";
import { prix as formatPrix, GUIDE_TAILLES } from "@/lib/produits";
import FenetreConnexion from "./FenetreConnexion";

// Stock par taille : absent = non suivi (cousu à la commande), 0 = épuisé sauf si la pièce est cousue à la commande.
export const dispo = (stock, surCommande, taille) => {
  const n = stock?.[taille];
  if (n === undefined) return { ok: true, enStock: false };
  if (n > 0) return { ok: true, enStock: true, reste: n };
  return { ok: !!surCommande, enStock: false };
};

const hauteur = (t) => GUIDE_TAILLES.find(([x]) => x === t)?.[1];
const SUR_MESURE = "sur-mesure";
const MESURES_VIDES = { hauteur: "", poitrine: "", longueur: "", precision: "", prenom: "", nom: "", email: "" };
const nombreOk = (v, min, max) => { const n = Number(String(v).replace(",", ".")); return Number.isFinite(n) && n >= min && n <= max; };

function Chevron({ sens = "droite" }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={sens === "droite" ? "M9 6l6 6-6 6" : "M15 6l-6 6 6 6"} />
    </svg>
  );
}

export default function AjoutPanier({ slug, nom, tailles, stock = {}, surCommande = true, prix, favori, variantes = [] }) {
  const unique = tailles.length === 1;
  const surMesurePossible = !unique;
  const [taille, setTaille] = useState(unique && dispo(stock, surCommande, tailles[0]).ok ? tailles[0] : null);
  const [quantite, setQuantite] = useState(1);
  const [etat, setEtat] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const [vue, setVue] = useState("liste");
  const [m, setM] = useState(MESURES_VIDES);
  const [essai, setEssai] = useState(false);
  const [erreur, setErreur] = useState("");
  const [monte, setMonte] = useState(false);
  const [compte, setCompte] = useState(null);
  const [connexion, setConnexion] = useState(false);
  const [voletCouleur, setVoletCouleur] = useState(false);
  const courante = variantes.find((v) => v.slug === slug);
  const declencheur = useRef(null);
  const volet = useRef(null);

  const estSurMesure = taille === SUR_MESURE;
  const choisie = taille && !estSurMesure ? dispo(stock, surCommande, taille) : null;
  const toutEpuise = tailles.every((t) => !dispo(stock, surCommande, t).ok) && !surMesurePossible;

  useEffect(() => setMonte(true), []);
  // Cliente connectée : prénom, nom et e-mail viennent de son compte, on ne les redemande pas
  const lireCompte = () => fetch("/api/compte", { cache: "no-store" }).then((r) => r.json()).then(({ client: c }) => {
    if (!c) return;
    setCompte(c);
    setM((x) => ({ ...x, prenom: c.prenom || x.prenom, nom: c.nom || x.nom, email: c.email || x.email }));
  }).catch(() => {});
  useEffect(() => { lireCompte(); }, []);
  // Volet ouvert : Échap le ferme, la page derrière ne défile plus, le focus va dans le volet
  useEffect(() => {
    if (!ouvert) return;
    const fermerEchap = (e) => e.key === "Escape" && !document.querySelector(".fenetre-connexion") && fermer();
    document.addEventListener("keydown", fermerEchap);
    const debordement = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => volet.current?.querySelector("button, input")?.focus(), 30);
    return () => { document.removeEventListener("keydown", fermerEchap); document.body.style.overflow = debordement; };
  }, [ouvert]);

  function ouvrir(v = estSurMesure ? "mesure" : "liste") { setVue(v); setOuvert(true); }
  function fermer() { setOuvert(false); setTimeout(() => declencheur.current?.focus(), 30); }
  const champ = (k) => (e) => setM((x) => ({ ...x, [k]: e.target.value }));

  const valides = {
    hauteur: nombreOk(m.hauteur, 40, 180),
    poitrine: nombreOk(m.poitrine, 30, 120),
    longueur: !m.longueur || nombreOk(m.longueur, 5, 150),
    prenom: m.prenom.trim().length > 0,
    nom: m.nom.trim().length > 0,
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(m.email.trim()),
  };
  const mesuresOk = Object.values(valides).every(Boolean);

  function utiliserMesures() {
    setEssai(true);
    if (!mesuresOk) return;
    setTaille(SUR_MESURE); setEtat(""); setErreur(""); setQuantite(1); fermer();
  }

  async function envoyerDemande() {
    setEtat("envoi"); setErreur("");
    try {
      const res = await fetch("/api/sur-mesure", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, quantite, ...m }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.erreur || "La demande n'est pas partie. Réessaie dans un instant.");
      setEtat("envoye");
    } catch (e) { setErreur(e.message); setEtat(""); }
  }

  function ajouter() {
    if (!taille) { setEtat("choisir"); ouvrir("liste"); return; }
    if (estSurMesure) { if (etat !== "envoye") envoyerDemande(); return; }
    ajouterAuPanier(slug, taille, quantite);
    setEtat("ajoute");
  }

  const texteChoix = estSurMesure ? `Sur mesure · ${m.hauteur} cm` : taille ? `${taille}${hauteur(taille) ? ` · ${hauteur(taille)}` : ""}` : "Sélectionner une taille";
  const libelleBouton = estSurMesure
    ? (etat === "envoye" ? "Demande envoyée ✓" : etat === "envoi" ? "Envoi…" : "Envoyer ma demande")
    : etat === "ajoute" ? "Ajouté ✓" : <>Ajouter au panier{prix ? <span className="ligne-achat-prix"> · {formatPrix(prix)}</span> : null}</>;

  const err = (k) => essai && !valides[k];
  const fenetre = ouvert && monte && createPortal(
    <div className="volet-voile" onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div className="volet" role="dialog" aria-modal="true" aria-label={vue === "mesure" ? "Taille sur mesure" : "Choisis ta taille"} ref={volet}>
        <span className="volet-poignee" aria-hidden="true" />
        <div className="volet-tete">
          {vue === "mesure" && <button type="button" className="volet-icone" onClick={() => setVue("liste")} aria-label="Retour aux tailles"><Chevron sens="gauche" /></button>}
          <h2>{vue === "mesure" ? "Taille sur mesure" : "Choisis ta taille"}</h2>
          <button type="button" className="volet-icone" onClick={fermer} aria-label="Fermer">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>

        {vue === "liste" ? (
          <>
            <div className="volet-tailles">
              {tailles.map((t) => {
                const d = dispo(stock, surCommande, t);
                return (
                  <button key={t} type="button" disabled={!d.ok} aria-pressed={t === taille} className={t === taille ? "actif" : ""}
                    onClick={() => { setTaille(t); setEtat(""); setQuantite(1); fermer(); }}>
                    <strong>{t}</strong>
                    <span className="volet-cm">{hauteur(t) || ""}</span>
                    <span className="volet-dispo">{!d.ok ? "Épuisé" : d.enStock ? (d.reste <= 2 ? `Plus que ${d.reste}` : "En stock") : ""}</span>
                  </button>
                );
              })}
            </div>
            {surMesurePossible && (
              <button type="button" className={`volet-sur-mesure ${estSurMesure ? "actif" : ""}`} onClick={() => setVue("mesure")}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="8" width="20" height="8" rx="1.5" /><path d="M6 8v3M10 8v4M14 8v3M18 8v4" /></svg>
                <span><strong>Sur mesure</strong><small>J&apos;ai les mesures exactes de mon enfant</small></span>
                <Chevron />
              </button>
            )}
            <a href="#guide-tailles" className="lien-souligne volet-guide"
              onClick={() => { fermer(); const d = document.getElementById("guide-tailles"); if (d) d.open = true; }}>Pas sûr·e ? Voir le guide des tailles</a>
          </>
        ) : (
          <form className="volet-formulaire" noValidate onSubmit={(e) => { e.preventDefault(); utiliserMesures(); }}>
            <p className="volet-intro">Chaque pièce est cousue à la commande : je l&apos;adapte à tes mesures. Tu ne paies rien maintenant : je vérifie tes mesures, puis je t&apos;envoie un lien de paiement.</p>
            <div className="volet-duo">
              <label><span>Hauteur de l&apos;enfant <span className="obligatoire">*</span></span>
                <span className={`volet-unite ${err("hauteur") ? "erreur" : ""}`}><input inputMode="decimal" value={m.hauteur} onChange={champ("hauteur")} placeholder="ex. 92" /><span>cm</span></span>
              </label>
              <label><span>Tour de poitrine <span className="obligatoire">*</span></span>
                <span className={`volet-unite ${err("poitrine") ? "erreur" : ""}`}><input inputMode="decimal" value={m.poitrine} onChange={champ("poitrine")} placeholder="ex. 54" /><span>cm</span></span>
              </label>
            </div>
            <label><span>Longueur souhaitée du vêtement <small>(facultatif)</small></span>
              <span className={`volet-unite ${err("longueur") ? "erreur" : ""}`}><input inputMode="decimal" value={m.longueur} onChange={champ("longueur")} placeholder="ex. 36" /><span>cm</span></span>
            </label>
            <label><span>Une précision ? <small>(facultatif)</small></span>
              <textarea rows={2} value={m.precision} onChange={champ("precision")} maxLength={1000} placeholder="Ex. : bras un peu longs, il grandit vite" />
            </label>
            {compte && valides.prenom && valides.nom && valides.email ? (
              <p className="volet-compte">Connecté·e : <strong>{m.prenom} {m.nom}</strong> · {m.email}</p>
            ) : (
              <>
                {!compte && (
                  <p className="volet-compte">Déjà cliente ? <button type="button" className="volet-lien" onClick={() => setConnexion(true)}>Me connecter</button> pour ne rien ressaisir.</p>
                )}
                <div className="volet-duo">
                  <label><span>Prénom <span className="obligatoire">*</span></span><input className={err("prenom") ? "erreur" : ""} autoComplete="given-name" value={m.prenom} onChange={champ("prenom")} /></label>
                  <label><span>Nom <span className="obligatoire">*</span></span><input className={err("nom") ? "erreur" : ""} autoComplete="family-name" value={m.nom} onChange={champ("nom")} /></label>
                </div>
                <label><span>E-mail <span className="obligatoire">*</span> <small>pour recevoir le lien de paiement</small></span>
                  <input className={err("email") ? "erreur" : ""} type="email" autoComplete="email" value={m.email} onChange={champ("email")} placeholder="prenom@exemple.fr" readOnly={!!compte?.email} />
                </label>
              </>
            )}
            {essai && !mesuresOk && <p className="volet-erreur">Vérifie les champs marqués * (hauteur et tour de poitrine en cm).</p>}
            <button type="submit" className="volet-valider">Utiliser ces mesures</button>
          </form>
        )}
      </div>
      {connexion && (
        <FenetreConnexion onFermer={() => setConnexion(false)}
          onConnecte={async () => { await lireCompte(); setConnexion(false); document.body.style.overflow = "hidden"; }} />
      )}
    </div>,
    document.body
  );

  const fenetreCouleur = voletCouleur && monte && createPortal(
    <div className="volet-voile" onClick={(e) => e.target === e.currentTarget && setVoletCouleur(false)}>
      <div className="volet" role="dialog" aria-modal="true" aria-label="Choisis ta couleur">
        <span className="volet-poignee" aria-hidden="true" />
        <div className="volet-tete">
          <h2>Choisis ta couleur</h2>
          <button type="button" className="volet-icone" onClick={() => setVoletCouleur(false)} aria-label="Fermer">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="volet-couleurs">
          {variantes.map((v) => (
            <Link key={v.slug} href={`/boutique/${v.slug}`} replace scroll={false} className={v.slug === slug ? "actif" : ""} onClick={() => setVoletCouleur(false)}>
              <i style={{ background: v.hex }} />{v.label}
            </Link>
          ))}
        </div>
      </div>
    </div>,
    document.body
  );

  return (
    <div className="ajout-panier">
      {!unique && (
        <div className={`fiche-bloc ${etat === "choisir" ? "a-choisir" : ""}`}>
          <div className="tailles-tete">
            <p className="libelle">Taille <span className="obligatoire" aria-hidden="true">*</span></p>
            <a href="#guide-tailles" className="lien-souligne tailles-guide"
              onClick={() => { const d = document.getElementById("guide-tailles"); if (d) d.open = true; }}>Guide des tailles</a>
          </div>
          <button type="button" ref={declencheur} className={`choix-taille ${taille ? "rempli" : ""} ${etat === "choisir" ? "erreur" : ""}`}
            aria-haspopup="dialog" aria-label={`Taille : ${texteChoix}`} onClick={() => ouvrir()}>
            <span>{texteChoix}</span><Chevron />
          </button>
          {etat === "choisir" && <p className="ess-erreur">Choisis une taille.</p>}
        </div>
      )}
      {choisie && (
        <p className="note dispo-taille">
          {choisie.enStock ? `● En stock${choisie.reste <= 2 ? ` (plus que ${choisie.reste})` : ""} : expédié sous 48 h` : "○ Cousu pour toi à la commande : 2 à 3 semaines"}
        </p>
      )}
      {estSurMesure && (
        <p className="note dispo-taille">
          {etat === "envoye"
            ? <>Demande envoyée ! Tu vas recevoir un e-mail de confirmation, puis le lien pour payer dès que j&apos;aurai validé tes mesures.</>
            : <>Sur mesure : rien à payer maintenant. Je vérifie tes mesures puis je t&apos;envoie un lien de paiement. <button type="button" className="bouton-texte lien-souligne" onClick={() => ouvrir("mesure")}>Modifier</button></>}
        </p>
      )}
      {erreur && <p className="ess-erreur">{erreur}</p>}
      {toutEpuise ? (
        <p className="message-etat">Épuisé pour le moment. <Link href="/contact" className="lien-souligne">Me prévenir</Link></p>
      ) : (
        <div className="ligne-achat">
          <div className="ligne-achat-choix">
            {!unique && (
              <button type="button" className={`choix-mobile ${taille ? "rempli" : ""} ${etat === "choisir" ? "erreur" : ""}`} onClick={() => ouvrir()} aria-haspopup="dialog">
                <span>{taille ? (estSurMesure ? "Sur mesure" : taille) : "Taille"}</span><Chevron />
              </button>
            )}
            {variantes.length > 1 && (
              <button type="button" className="choix-mobile rempli" onClick={() => setVoletCouleur(true)} aria-haspopup="dialog">
                <i style={{ background: courante?.hex }} /><span>{courante?.label || "Couleur"}</span><Chevron />
              </button>
            )}
          </div>
          <div className="quantite">
            <button type="button" onClick={() => setQuantite(Math.max(1, quantite - 1))} aria-label="Moins">−</button>
            <span>{quantite}</span>
            <button type="button" aria-label="Plus"
              onClick={() => setQuantite(choisie?.enStock && !surCommande ? Math.min(choisie.reste, quantite + 1) : Math.min(20, quantite + 1))}>+</button>
          </div>
          {favori && <div className="ligne-achat-favori">{favori}</div>}
          <button className={`bouton bouton-plein ${taille ? "" : "sans-taille grise"}`} onClick={ajouter} disabled={etat === "envoi"}
            aria-disabled={!taille} title={taille ? undefined : "Choisis d'abord une taille"}>
            {libelleBouton}
          </button>
        </div>
      )}
      {etat === "ajoute" && (
        <p className="message-etat">Ajouté au panier. <Link href="/panier" className="lien-souligne">Voir le panier</Link></p>
      )}
      {fenetre}
      {fenetreCouleur}
    </div>
  );
}
