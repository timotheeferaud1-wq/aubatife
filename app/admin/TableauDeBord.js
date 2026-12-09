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
      <Etincelle valeurs={serie} />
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
export default function TableauDeBord({ api, produits, vignette, aller }) {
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
  if (erreur && !d) return <p className="ess-erreur">{erreur}</p>;
  if (!d) return <p className="bo-gris">Chargement du tableau de bord…</p>;

  const semaine = d.granularite === "semaine";
  const periode = semaine ? "4 semaines" : "7 jours";
  const p = d.periode, a = d.avant, r = d.records;
  const s = (cle) => d.serie.map((x) => x[cle]);
  const pctEtape = (i) => (i >= 2 && d.entonnoir[0].valeur && d.entonnoir[i].valeur ? `${Math.round((d.entonnoir[i].valeur / d.entonnoir[0].valeur) * 100)} %` : null);
  const mobile = d.appareils.find((x) => x.nom === "mobile");

  return (
    <div className={`tb ${rafraichit ? "tb-rafraichit" : ""}`}>
      <div className="tb-entete">
        <div>
          <h1>Bonjour {PRENOM} <span className="tb-or">✶</span></h1>
          <p className="tb-gris">{dateLongue(d.aujourdhui)} · ta boutique est ouverte depuis {r.jours_ouverture} jour{r.jours_ouverture > 1 ? "s" : ""}</p>
        </div>
        <div className="tb-bascule" role="tablist" aria-label="Regrouper les chiffres">
          {[["jour", "Jour par jour"], ["semaine", "Semaine par semaine"]].map(([id, l]) => (
            <button key={id} role="tab" aria-selected={granularite === id} className={granularite === id ? "actif" : ""} onClick={() => setGranularite(id)}>{l}</button>
          ))}
        </div>
      </div>

      <MotDeLAtelier api={api} granularite={granularite} />

      <p className="tb-periode">Sur les {periode === "7 jours" ? "7 derniers jours" : "4 dernières semaines"}, comparé aux {periode} d&apos;avant</p>
      <div className="tb-tuiles">
        <Tuile libelle="Visiteurs" valeur={nombre(p.visiteurs)} sous={`${nombre(p.pages_vues)} pages vues`} maintenant={p.visiteurs} avant={a.visiteurs} periode={periode} serie={s("visiteurs")} />
        <Tuile libelle="Fiches produits vues" valeur={nombre(p.vues_produits)} maintenant={p.vues_produits} avant={a.vues_produits} periode={periode} serie={s("vues_produits")} />
        <Tuile libelle="Coups de cœur ♡" valeur={nombre(p.favoris)} sous="mises en favoris" maintenant={p.favoris} avant={a.favoris} periode={periode} serie={s("favoris")} />
        <Tuile libelle="Ajouts au panier" valeur={nombre(p.ajouts)} sous={p.paniers ? `${p.paniers} panier${p.paniers > 1 ? "s" : ""}` : null} maintenant={p.ajouts} avant={a.ajouts} periode={periode} serie={s("ajouts")} />
        <Tuile libelle="Demandes de commande" valeur={nombre(p.demandes)} sous={p.montant_demandes ? euros(p.montant_demandes) : null} maintenant={p.demandes} avant={a.demandes} periode={periode} serie={s("demandes")} />
        <Tuile libelle="Abonné·es à la lettre" valeur={`+${nombre(p.abonnes)}`} sous={`${r.abonnes_total} au total`} maintenant={p.abonnes} avant={a.abonnes} periode={periode} serie={s("abonnes")} />
      </div>

      <Graphique serie={d.serie} semaine={semaine} />

      <div className="tb-deux">
        <section className="tb-carte">
          <h2>Le chemin vers la commande</h2>
          <p className="tb-gris tb-sous">Combien de personnes passent chaque étape, sur les {periode === "7 jours" ? "7 derniers jours" : "4 dernières semaines"}</p>
          <Barres lignes={d.entonnoir.map((e, i) => ({ nom: e.etape, valeur: e.valeur, note: pctEtape(i) ? `${pctEtape(i)} des visiteurs` : null }))} />
          <p className="tb-astuce">Chaque demande de commande est une famille qui a choisi tes créations parmi toutes les autres. ✶</p>
        </section>

        <section className="tb-carte">
          <h2>D&apos;où viennent tes visiteurs</h2>
          <p className="tb-gris tb-sous">Premier site d&apos;où ils arrivent</p>
          {d.sources.length ? <Barres lignes={d.sources.map((x) => ({ nom: x.nom, valeur: x.valeur, note: `${Math.round(x.part * 100)} %` }))} /> : <p className="bo-vide">Pas encore de visite sur la période.</p>}
          {d.appareils.length > 0 && (
            <>
              <h3 className="tb-h3">Sur quel écran</h3>
              <div className="tb-segments" role="img" aria-label={d.appareils.map((x) => `${x.nom} ${Math.round(x.part * 100)} %`).join(", ")}>
                {d.appareils.map((x) => <span key={x.nom} className={`tb-segment tb-segment-${x.nom}`} style={{ flexGrow: x.valeur }}>{x.part >= 0.15 ? `${Math.round(x.part * 100)} %` : ""}</span>)}
              </div>
              <p className="tb-legende">
                {d.appareils.map((x) => <span key={x.nom}><span className={`tb-cle tb-cle-${x.nom}`} /> {x.nom[0].toUpperCase() + x.nom.slice(1)} </span>)}
              </p>
              {mobile && mobile.part >= 0.4 && <p className="tb-astuce">{Math.round(mobile.part * 100)} % regardent sur téléphone : de belles photos verticales font toute la différence.</p>}
            </>
          )}
          {(d.villes.length > 0 || d.pays.length > 0) && (
            <div className="tb-puces">
              {(d.villes.length ? d.villes : d.pays).map((x) => <span key={x.cle} className="tb-puce">{nomPays(x.cle)} · {x.valeur}</span>)}
            </div>
          )}
        </section>
      </div>

      <div className="tb-deux">
        <section className="tb-carte">
          <h2>Les pièces qui font craquer</h2>
          <p className="tb-gris tb-sous">Les plus regardées et ajoutées au panier</p>
          {d.pieces.length ? (
            <ul className="tb-pieces">
              {d.pieces.map((x, i) => {
                const pr = produit[x.slug];
                return (
                  <li key={x.slug}>
                    <span className="tb-rang">{i + 1}</span>
                    {pr ? vignette(pr) : <span className="bo-vignette" />}
                    <span className="tb-pieces-nom"><strong>{pr ? pr.nom : x.nom}</strong><span className="tb-gris">{pr ? pr.couleur_label : ""}</span></span>
                    <span className="tb-pieces-chiffres"><span title="Vues de la fiche">◉ {x.vues}</span><span title="Mises en favoris" className={x.favoris ? "tb-fort" : ""}>♥ {x.favoris}</span><span title="Ajouts au panier" className={x.ajouts ? "tb-fort" : ""}>⊕ {x.ajouts}</span></span>
                  </li>
                );
              })}
            </ul>
          ) : <p className="bo-vide">Les pièces regardées apparaîtront ici.</p>}
        </section>

        <section className="tb-carte tb-jalons">
          <h2>Tes jalons depuis l&apos;ouverture</h2>
          <div className="tb-heros">
            <strong>{nombre(r.visiteurs_total)}</strong>
            <span>visites depuis le {dateCourte(r.ouverture)}</span>
          </div>
          <ul>
            {r.meilleur_jour && <li><span className="tb-jalon-icone">☀</span><span>Meilleure journée</span><strong>{r.meilleur_jour.visiteurs} visiteurs · {dateCourte(r.meilleur_jour.jour)}</strong></li>}
            <li><span className="tb-jalon-icone">✶</span><span>Demandes de commande</span><strong>{r.demandes_total ? `${r.demandes_total} · ${euros(r.montant_demandes_total)}` : "la première arrive ✶"}</strong></li>
            {r.pieces_demandees > 0 && <li><span className="tb-jalon-icone">✂</span><span>Pièces demandées</span><strong>{r.pieces_demandees}</strong></li>}
            <li><span className="tb-jalon-icone">♥</span><span>Coups de cœur</span><strong>{r.favoris_total || "bientôt"}</strong></li>
            <li><span className="tb-jalon-icone">♡</span><span>Ajouts au panier</span><strong>{r.ajouts_total || "bientôt"}</strong></li>
            <li><span className="tb-jalon-icone">✉</span><span>Abonné·es à la lettre</span><strong>{r.abonnes_total || "bientôt"}</strong></li>
          </ul>
          {r.ca_valide_total === 0 && r.demandes_total > 0 && (
            <button className="tb-appel" onClick={() => aller("commandes")}>{r.demandes_total} demande{r.demandes_total > 1 ? "s" : ""} attend{r.demandes_total > 1 ? "ent" : ""} ta réponse →</button>
          )}
        </section>
      </div>

      <section className="tb-carte">
        <h2>Les dernières bonnes nouvelles</h2>
        {d.fil.length ? (
          <ul className="tb-fil">
            {d.fil.map((e, i) => (
              <li key={i} className={`tb-fil-${e.type}`}>
                <span className="tb-fil-icone" aria-hidden="true">{e.type === "demande" ? "✶" : e.type === "abonne" ? "✉" : e.type === "favori" ? "♥" : "♡"}</span>
                <span className="tb-fil-texte">{e.texte}{e.montant ? <strong> · {euros(e.montant)}</strong> : null}</span>
                <span className="tb-gris tb-fil-quand">{ilYa(e.quand)}</span>
              </li>
            ))}
          </ul>
        ) : <p className="bo-vide">Les prochaines bonnes nouvelles s&apos;afficheront ici.</p>}
      </section>

      <p className="tb-note">Visites : Vercel Web Analytics jusqu&apos;au 9 décembre, puis mesure du site (sans cookie, tes propres visites ne sont pas comptées). Paniers, demandes et abonné·es : base de la boutique. Certains visiteurs étrangers peuvent être des robots.</p>
    </div>
  );
}
