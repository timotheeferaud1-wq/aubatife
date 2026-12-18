"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

// Tableau de bord de l'atelier : un coup d'œil chaleureux sur la boutique, jour par jour ou semaine par semaine.

const PRENOM = "Marie-Laure";
const nombre = (n) => Number(n || 0).toLocaleString("fr-FR");
const euros = (n) => `${Number(n || 0).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €`;
const dateLongue = (j) => new Date(`${j}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const dateCourte = (j) => new Date(`${j}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" });
const ilYa = (t) => {
  const min = Math.round((Date.now() - new Date(t)) / 6e4);
  if (min < 60) return `il y a ${Math.max(1, min)} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const j = Math.round(h / 24);
  return j === 1 ? "hier" : `il y a ${j} jours`;
};
const nomPays = (code) => { try { return code.length === 2 ? new Intl.DisplayNames(["fr"], { type: "region" }).of(code) : code; } catch { return code; } };
const libelleBarre = (x, semaine) => (semaine ? `Semaine du ${dateCourte(x.debut)}` : dateLongue(x.debut));

/* ---------- Évolution par rapport à la période d'avant ---------- */
function Evolution({ maintenant, avant, periode }) {
  if (!avant && !maintenant) return <span className="tb-evo tb-evo-calme">—</span>;
  if (!avant) return <span className="tb-evo tb-evo-haut">Nouveau</span>;
  const pct = Math.round(((maintenant - avant) / avant) * 100);
  if (pct === 0) return <span className="tb-evo tb-evo-calme">= {periode}</span>;
  return pct > 0
    ? <span className="tb-evo tb-evo-haut" title={`Par rapport aux ${periode} d'avant`}>▲ +{pct} %</span>
    : <span className="tb-evo tb-evo-calme" title={`Par rapport aux ${periode} d'avant`}>▼ {pct} %</span>;
}

/* ---------- Petite courbe d'une tuile ---------- */
function Etincelle({ valeurs }) {
  const max = Math.max(1, ...valeurs);
  const l = 120, h = 32;
  const pts = valeurs.map((v, i) => [(i / Math.max(1, valeurs.length - 1)) * l, h - 3 - (v / max) * (h - 6)]);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [dx, dy] = pts[pts.length - 1] || [0, h];
  return (
    <svg className="tb-etincelle" viewBox={`0 0 ${l} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`${d} L${l} ${h} L0 ${h} Z`} className="tb-etincelle-aire" />
      <path d={d} className="tb-etincelle-ligne" vectorEffect="non-scaling-stroke" />
      <circle cx={dx} cy={dy} r="3.5" className="tb-etincelle-point" />
    </svg>
  );
}

function Tuile({ libelle, valeur, sous, maintenant, avant, periode, serie }) {
  return (
    <div className="tb-carte tb-tuile">
      <span className="tb-tuile-libelle">{libelle}</span>
      <strong className="tb-tuile-valeur">{valeur}</strong>
      <div className="tb-tuile-pied">
        <Evolution maintenant={maintenant} avant={avant} periode={periode} />
        {sous && <span className="tb-gris">{sous}</span>}
      </div>
      {serie && <Etincelle valeurs={serie} />}
    </div>
  );
}

/* ---------- Graphique principal : visiteurs par jour / semaine ---------- */
function Graphique({ serie, semaine }) {
  const [survol, setSurvol] = useState(null);
  const [tableau, setTableau] = useState(false);
  const boite = useRef(null);
  const [largeur, setLargeur] = useState(760);
  useEffect(() => {
    if (!boite.current) return;
    const obs = new ResizeObserver(([e]) => setLargeur(Math.round(e.contentRect.width)));
    obs.observe(boite.current);
    return () => obs.disconnect();
  }, [tableau]);
  const L = Math.max(300, largeur), H = L < 500 ? 200 : 240, G = 34, B = 26, HAUT = 18;
  const max = Math.max(4, ...serie.map((x) => x.visiteurs));
  const pas = max <= 10 ? 2 : max <= 25 ? 5 : max <= 60 ? 10 : max <= 150 ? 25 : 50;
  const plafond = Math.ceil(max / pas) * pas;
  const graduations = Array.from({ length: plafond / pas + 1 }, (_, i) => i * pas);
  const largeurCol = (L - G) / serie.length;
  const epaisseur = Math.min(24, largeurCol * 0.62);
  const y = (v) => H - B - (v / plafond) * (H - B - HAUT);
  const record = serie.reduce((m, x, i) => (x.visiteurs > (serie[m]?.visiteurs ?? -1) ? i : m), 0);
  const tousLesCombien = Math.max(1, Math.ceil(serie.length / Math.max(3, Math.floor(L / 80))));

  const montrer = (i, e) => {
    const r = boite.current?.getBoundingClientRect();
    const x = G + largeurCol * i + largeurCol / 2;
    const gauche = Math.min(Math.max(x, 95), (r?.width || L) - 95);
    setSurvol({ i, gauche, haut: y(serie[i].visiteurs), clavier: !e });
  };

  return (
    <section className="tb-carte tb-graphique">
      <div className="tb-carte-tete">
        <div>
          <h2>Tes visiteurs {semaine ? "semaine par semaine" : "jour par jour"}</h2>
          <p className="tb-gris">{semaine ? `Les ${serie.length} dernières semaines` : `Les ${serie.length} derniers jours`} · touche ou survole une barre pour le détail</p>
        </div>
        <button className="tb-lien" onClick={() => setTableau(!tableau)}>{tableau ? "Voir le graphique" : "Voir en tableau"}</button>
      </div>

      {tableau ? (
        <div className="tb-tableau-defile">
          <table className="bo-table">
            <thead><tr><th>{semaine ? "Semaine" : "Jour"}</th><th className="droite">Visiteurs</th><th className="droite">Pages vues</th><th className="droite">Ajouts au panier</th><th className="droite">Demandes</th></tr></thead>
            <tbody>
              {[...serie].reverse().map((x) => (
                <tr key={x.debut}><td>{semaine ? `Semaine du ${dateCourte(x.debut)}` : dateCourte(x.debut)}</td><td className="droite">{x.visiteurs}</td><td className="droite">{x.pages_vues}</td><td className="droite">{x.ajouts}</td><td className="droite">{x.demandes}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="tb-graphique-boite" ref={boite} onPointerLeave={() => setSurvol(null)}>
          <svg viewBox={`0 0 ${L} ${H}`} width={L} height={H} role="img" aria-label={`Visiteurs ${semaine ? "par semaine" : "par jour"}`}>
            {graduations.map((g) => (
              <g key={g}>
                <line x1={G} x2={L} y1={y(g)} y2={y(g)} className="tb-grille" />
                <text x={G - 8} y={y(g) + 4} textAnchor="end" className="tb-axe">{g}</text>
              </g>
            ))}
            {serie.map((x, i) => {
              const cx = G + largeurCol * i + largeurCol / 2;
              const haut = y(x.visiteurs), bas = H - B, hauteur = Math.max(0, bas - haut);
              const r = Math.min(4, hauteur, epaisseur / 2);
              const gauche = cx - epaisseur / 2, droite = cx + epaisseur / 2;
              const enCours = i === serie.length - 1;
              return (
                <g key={x.debut}>
                  {hauteur > 0 && (
                    <path className={`tb-barre ${survol?.i === i ? "survol" : ""} ${enCours ? "en-cours" : ""}`}
                      d={`M${gauche} ${bas} L${gauche} ${haut + r} Q${gauche} ${haut} ${gauche + r} ${haut} L${droite - r} ${haut} Q${droite} ${haut} ${droite} ${haut + r} L${droite} ${bas} Z`} />
                  )}
                  {x.demandes > 0 && <text x={cx} y={haut - 6} textAnchor="middle" className="tb-etoile-demande">✶</text>}
                  {i === record && x.visiteurs > 0 && <text x={cx} y={haut - (x.demandes ? 20 : 7)} textAnchor="middle" className="tb-record">record</text>}
                  {(i % tousLesCombien === 0 || enCours) && (
                    <text x={cx} y={H - 8} textAnchor="middle" className="tb-axe">{enCours ? (semaine ? "cette sem." : "auj.") : dateCourte(x.debut)}</text>
                  )}
                  <rect x={G + largeurCol * i} y={0} width={largeurCol} height={H - B} fill="transparent" tabIndex={0}
                    aria-label={`${libelleBarre(x, semaine)} : ${x.visiteurs} visiteurs`}
                    onPointerMove={(e) => montrer(i, e)} onPointerDown={(e) => montrer(i, e)} onFocus={() => montrer(i)} onBlur={() => setSurvol(null)} />
                </g>
              );
            })}
            <line x1={G} x2={L} y1={H - B} y2={H - B} className="tb-base" />
          </svg>
          {survol && (() => {
            const x = serie[survol.i];
            return (
              <div className="tb-bulle" style={{ left: survol.gauche, top: survol.haut }}>
                <span className="tb-bulle-titre">{libelleBarre(x, semaine)}{survol.i === serie.length - 1 ? " (en cours)" : ""}</span>
                <strong>{x.visiteurs} visiteur{x.visiteurs > 1 ? "s" : ""}</strong>
                <span>{x.pages_vues} pages vues · {x.vues_produits} fiches produits</span>
                {(x.ajouts > 0 || x.demandes > 0 || x.abonnes > 0 || x.favoris > 0) && (
                  <span>{[x.favoris && `${x.favoris} favori${x.favoris > 1 ? "s" : ""}`, x.ajouts && `${x.ajouts} ajout${x.ajouts > 1 ? "s" : ""} au panier`, x.demandes && `✶ ${x.demandes} demande${x.demandes > 1 ? "s" : ""}`, x.abonnes && `${x.abonnes} abonné·e${x.abonnes > 1 ? "s" : ""}`].filter(Boolean).join(" · ")}</span>
                )}
              </div>
            );
          })()}
          <p className="tb-legende"><span className="tb-cle" /> Visiteurs <span className="tb-etoile-demande">✶</span> jour avec une demande de commande</p>
        </div>
      )}
    </section>
  );
}

/* ---------- Barres horizontales (entonnoir, sources) ---------- */
function Barres({ lignes, format = nombre }) {
  const max = Math.max(1, ...lignes.map((l) => l.valeur));
  return (
    <ul className="tb-barres">
      {lignes.map((l) => (
        <li key={l.nom} title={l.aide || `${l.nom} : ${format(l.valeur)}`}>
          <span className="tb-barres-nom">{l.nom}{l.note && <span className="tb-gris"> · {l.note}</span>}</span>
          <span className="tb-barres-piste">
            <span className="tb-barres-rail"><span className="tb-barres-plein" style={{ width: `${Math.max(l.valeur ? 2 : 0, (l.valeur / max) * 100)}%` }} /></span>
            <span className="tb-barres-valeur">{format(l.valeur)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Le mot de l'atelier (IA) ---------- */
function MotDeLAtelier({ api, granularite }) {
  const [mot, setMot] = useState(null);
  const [charge, setCharge] = useState(true);
  const charger = useCallback(async (regenerer = false) => {
    setCharge(true);
    try { const r = await api(`/api/admin/tableau-de-bord?mot=1&granularite=${granularite}${regenerer ? "&regenerer=1" : ""}`); setMot(r.mot); }
    catch { setMot(null); }
    setCharge(false);
  }, [api, granularite]);
  useEffect(() => { charger(); }, [charger]);

  return (
    <section className={`tb-mot ${charge ? "charge" : ""}`}>
      <div className="tb-mot-tete">
        <span className="tb-mot-surtitre">✶ Le mot de l&apos;atelier</span>
        <button className="tb-mot-bouton" onClick={() => charger(true)} disabled={charge} title="Demander à l'IA de réécrire le mot">{charge ? "L'IA lit tes chiffres…" : "↻ Réécrire"}</button>
      </div>
      {mot ? (
        <>
          <h2 className="tb-mot-titre">{mot.titre}</h2>
          <p className="tb-mot-message">{mot.message}</p>
          <div className="tb-mot-corps">
            <ul className="tb-mot-points">{mot.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
            {mot.idee && <div className="tb-mot-idee"><span>Idée de la semaine</span><p>{mot.idee}</p></div>}
          </div>
          <p className="tb-mot-note">{mot.ia ? "Rédigé par l'IA à partir de tes chiffres du jour." : "Écrit à partir de tes chiffres du jour."}</p>
        </>
      ) : charge ? (
        <div className="tb-mot-attente"><span /><span /><span /></div>
      ) : (
        <p className="tb-mot-message">Le mot du jour n&apos;a pas pu être écrit. Réessaie dans un instant.</p>
      )}
    </section>
  );
}

/* ---------- Page ---------- */
const ETAPES_CMD = { nouvelle: ["Demande", "alerte"], payee: ["À lancer", "alerte"], preparation: ["En création", "info"], expediee: ["Expédiée", "info"], livree: ["Livrée", "ok"], annulee: ["Annulée", "danger"] };
const ACTIVES = ["nouvelle", "payee", "preparation", "expediee", "livree"];

export default function TableauDeBord({ api, produits, vignette, aller, commandes = [], ouvrirCommande }) {
  const [granularite, setGranularite] = useState("jour");
  const [d, setD] = useState(null);
  const [erreur, setErreur] = useState("");
  const [rafraichit, setRafraichit] = useState(false);

  useEffect(() => {
    let actif = true;
    setRafraichit(true);
    api(`/api/admin/tableau-de-bord?granularite=${granularite}`)
      .then((r) => { if (actif) { setD(r); setErreur(""); } })
      .catch((e) => actif && setErreur(e.message))
      .finally(() => actif && setRafraichit(false));
    return () => { actif = false; };
  }, [api, granularite]);

  const produit = useMemo(() => Object.fromEntries((produits || []).map((p) => [p.slug, p])), [produits]);
  const semaine = granularite === "semaine";
  const jours = semaine ? 28 : 7;
  // Commandes réelles (sans les essais ni les paiements non aboutis), sur la période et celle d'avant
  const ventes = useMemo(() => {
    const reelles = commandes.filter((c) => !c.est_test && ACTIVES.includes(c.statut));
    const depuis = (n) => Date.now() - n * 864e5;
    const dans = (c, de, a) => { const t = new Date(c.payee_le || c.created_at).getTime(); return t >= de && t < a; };
    const maintenant = reelles.filter((c) => dans(c, depuis(jours), Infinity));
    const avant = reelles.filter((c) => dans(c, depuis(2 * jours), depuis(jours)));
    const somme = (xs) => xs.reduce((t, c) => t + Number(c.total || 0), 0);
    return {
      n: maintenant.length, nAvant: avant.length, ca: somme(maintenant), caAvant: somme(avant),
      aLancer: reelles.filter((c) => ["nouvelle", "payee"].includes(c.statut)).length,
      dernieres: reelles.slice(0, 5),
    };
  }, [commandes, jours]);

  if (erreur && !d) return <p className="ess-erreur">{erreur}</p>;
  if (!d) return <p className="bo-gris">Chargement du tableau de bord…</p>;

  const periode = semaine ? "4 semaines" : "7 jours";
  const p = d.periode, a = d.avant, r = d.records;

  return (
    <div className={`tb tb-epure ${rafraichit ? "tb-rafraichit" : ""}`}>
      <div className="tb-entete">
        <div>
          <p className="tb-date">{dateLongue(d.aujourdhui)} · ouverte depuis {r.jours_ouverture} jour{r.jours_ouverture > 1 ? "s" : ""}</p>
          <h1>Bonjour {PRENOM}</h1>
        </div>
        <div className="tb-entete-droite">
          <a className="tb-lien" href="https://vercel.com/timotheeferaud1-wqs-projects/aubatife/analytics" target="_blank" rel="noreferrer">Visites sur Vercel ↗</a>
          <div className="tb-bascule" role="tablist" aria-label="Période">
            {[["jour", "7 jours"], ["semaine", "4 semaines"]].map(([id, l]) => (
              <button key={id} role="tab" aria-selected={granularite === id} className={granularite === id ? "actif" : ""} onClick={() => setGranularite(id)}>{l}</button>
            ))}
          </div>
        </div>
      </div>

      <MotDeLAtelier api={api} granularite={granularite} />

      <div className="tb-tuiles tb-tuiles-4">
        <Tuile libelle="Commandes" valeur={nombre(ventes.n)} sous={ventes.aLancer ? `dont ${ventes.aLancer} à lancer` : null} maintenant={ventes.n} avant={ventes.nAvant} periode={periode} />
        <Tuile libelle="Chiffre d'affaires" valeur={euros(ventes.ca)} maintenant={ventes.ca} avant={ventes.caAvant} periode={periode} />
        <Tuile libelle="Ajouts au panier" valeur={nombre(p.ajouts)} sous={p.paniers ? `${p.paniers} panier${p.paniers > 1 ? "s" : ""}` : null} maintenant={p.ajouts} avant={a.ajouts} periode={periode} />
        <Tuile libelle="Favoris" valeur={nombre(p.favoris)} sous={d.pieces[0] && produit[d.pieces[0].slug] ? `${produit[d.pieces[0].slug].nom} en tête` : null} maintenant={p.favoris} avant={a.favoris} periode={periode} />
      </div>

      <section className="tb-carte">
        <div className="tb-carte-tete">
          <h2>Dernières commandes</h2>
          <button className="tb-lien" onClick={() => aller("commandes")}>Toutes les commandes →</button>
        </div>
        {ventes.dernieres.length ? (
          <div className="bo-defile">
            <table className="bo-table tb-commandes">
              <thead><tr><th>N°</th><th>Cliente</th><th>Pièces</th><th>Étape</th><th className="droite">Total</th></tr></thead>
              <tbody>
                {ventes.dernieres.map((c) => {
                  const [etape, ton] = ETAPES_CMD[c.statut] || [c.statut, "neutre"];
                  const lignes = c.lignes || [];
                  return (
                    <tr key={c.id} className="cliquable" onClick={() => ouvrirCommande?.(c.id)}>
                      <td><strong>#{c.numero}</strong></td>
                      <td>{c.nom}</td>
                      <td className="tb-gris">{lignes[0] ? `${lignes[0].nom} · ${lignes[0].taille}` : ""}{lignes.length > 1 ? ` + ${lignes.length - 1}` : ""}</td>
                      <td><span className={`bo-badge bo-badge-${ton}`}>{etape}</span></td>
                      <td className="droite">{euros(c.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="bo-vide">Les commandes s&apos;afficheront ici dès la première.</p>}
      </section>

      <div className="tb-deux">
        <section className="tb-carte">
          <h2>Les pièces qui plaisent</h2>
          <p className="tb-gris tb-sous">Les plus mises en favoris et au panier</p>
          {d.pieces.length ? (
            <ul className="tb-pieces">
              {d.pieces.slice(0, 5).map((x, i) => {
                const pr = produit[x.slug];
                return (
                  <li key={x.slug}>
                    <span className="tb-rang">{i + 1}</span>
                    {pr ? vignette(pr) : <span className="bo-vignette" />}
                    <span className="tb-pieces-nom"><strong>{pr ? pr.nom : x.nom}</strong><span className="tb-gris">{pr ? pr.couleur_label : ""}</span></span>
                    <span className="tb-pieces-chiffres"><span title="Mises en favoris">♡ {x.favoris}</span><span title="Ajouts au panier">+ {x.ajouts}</span></span>
                  </li>
                );
              })}
            </ul>
          ) : <p className="bo-vide">Les pièces les plus aimées apparaîtront ici.</p>}
        </section>

        <section className="tb-carte tb-jalons">
          <h2>Depuis l&apos;ouverture</h2>
          <p className="tb-gris tb-sous">Le {dateCourte(r.ouverture)}</p>
          <ul>
            <li><span>Commandes et demandes</span><strong>{r.demandes_total ? `${r.demandes_total} · ${euros(r.montant_demandes_total)}` : "la première arrive"}</strong></li>
            {r.pieces_demandees > 0 && <li><span>Pièces commandées</span><strong>{r.pieces_demandees}</strong></li>}
            <li><span>Favoris</span><strong>{r.favoris_total || "—"}</strong></li>
            <li><span>Ajouts au panier</span><strong>{r.ajouts_total || "—"}</strong></li>
            <li><span>Abonnées à la lettre</span><strong>{r.abonnes_total || "—"}</strong></li>
          </ul>
        </section>
      </div>
    </div>
  );
}
