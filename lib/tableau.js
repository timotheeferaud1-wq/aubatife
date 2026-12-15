// Tableau de bord de l'atelier (serveur uniquement) : visites, paniers, commandes, abonné·es,
// jour par jour ou semaine par semaine, et « le mot de l'atelier » rédigé par l'IA.
// Visites : historique importé de Vercel Web Analytics (table visites_historique) jusqu'au 9/12/2026,
// puis mesure du site lui-même (table visites, sans cookie).

const VALIDEES = ["payee", "preparation", "expediee", "livree"];
const FUSEAU = "Europe/Paris";

export const jourParis = (d = new Date()) => new Date(d).toLocaleDateString("sv-SE", { timeZone: FUSEAU });
const ajouterJours = (jour, n) => { const d = new Date(`${jour}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const lundi = (jour) => { const d = new Date(`${jour}T12:00:00Z`); return ajouterJours(jour, -((d.getUTCDay() + 6) % 7)); };
const ecartJours = (a, b) => Math.round((new Date(`${b}T12:00:00Z`) - new Date(`${a}T12:00:00Z`)) / 864e5);

// Lit toutes les lignes d'une requête, 1000 par 1000 (limite de Supabase)
async function tout(fabrique) {
  const lignes = [];
  for (let de = 0; de < 50000; de += 1000) {
    const { data, error } = await fabrique().range(de, de + 999);
    if (error) throw error;
    lignes.push(...data);
    if (data.length < 1000) break;
  }
  return lignes;
}

const ajouter = (objet, cle, n = 1) => { if (cle !== undefined && cle !== null) objet[cle] = (objet[cle] || 0) + n; };
const classer = (objet, n = 8) => Object.entries(objet).sort((a, b) => b[1] - a[1]).slice(0, n).map(([cle, valeur]) => ({ cle, valeur }));

const SOURCES = { "": "Accès direct", instagram: "Instagram", facebook: "Facebook", google: "Google", pinterest: "Pinterest", tiktok: "TikTok" };

export async function calculerTableau(db, granularite = "jour") {
  const aujourdhui = jourParis();
  const parSemaine = granularite === "semaine";
  // Graphique : 30 jours ou 12 semaines ; comparaison : 7 jours ou 4 semaines, et la période d'avant
  const debutGraphique = parSemaine ? ajouterJours(lundi(aujourdhui), -7 * 11) : ajouterJours(aujourdhui, -29);
  const dureePeriode = parSemaine ? 28 : 7;
  const debutPeriode = ajouterJours(aujourdhui, -(dureePeriode - 1));
  const debutAvant = ajouterJours(debutPeriode, -dureePeriode);
  const depuis = debutAvant < debutGraphique ? debutAvant : debutGraphique;

  const [historique, vJour, vPages, vRef, vApp, vLieux, ajouts, commandes, abonnes, produits, coeurs] = await Promise.all([
    tout(() => db.from("visites_historique").select("*").order("jour")),
    tout(() => db.from("v_visites_jour").select("*").gte("jour", depuis)),
    tout(() => db.from("v_visites_pages").select("*").gte("jour", depuis)),
    tout(() => db.from("v_visites_referents").select("*").gte("jour", debutPeriode)),
    tout(() => db.from("v_visites_appareils").select("*").gte("jour", debutPeriode)),
    tout(() => db.from("v_visites_lieux").select("*").gte("jour", debutPeriode)),
    tout(() => db.from("evenements_panier").select("created_at, slug, taille, quantite, source, visiteur").eq("est_test", false).order("created_at", { ascending: false })),
    tout(() => db.from("commandes").select("created_at, total, statut, prenom, nom, lignes").eq("est_test", false).order("created_at", { ascending: false })),
    tout(() => db.from("abonnes_newsletter").select("prenom, source, abonne, abonne_le").eq("est_test", false).order("abonne_le", { ascending: false })),
    tout(() => db.from("produits").select("slug, nom, couleur_label")),
    tout(() => db.from("evenements_favoris").select("created_at, slug").eq("action", "ajout").eq("est_test", false).order("created_at", { ascending: false })),
  ]);
  const nomProduit = Object.fromEntries(produits.map((p) => [p.slug, `${p.nom} ${String(p.couleur_label || "").toLowerCase()}`.trim()]));

  // Une ligne par jour --------------------------------------------------------
  const jours = {};
  const jourDe = (j) => (jours[j] ||= { jour: j, visiteurs: 0, pages_vues: 0, vues_produits: 0, ajouts: 0, paniers: new Set(), favoris: 0, demandes: 0, montant_demandes: 0, ca: 0, abonnes: 0 });
  const joursHisto = new Set(historique.map((h) => h.jour));
  for (const h of historique) {
    const j = jourDe(h.jour);
    j.visiteurs = h.visiteurs; j.pages_vues = h.pages_vues;
    j.vues_produits = Object.entries(h.pages || {}).filter(([c]) => c.startsWith("/boutique/")).reduce((s, [, n]) => s + n, 0);
  }
  for (const v of vJour) if (!joursHisto.has(v.jour)) { const j = jourDe(v.jour); j.visiteurs = v.visiteurs; j.pages_vues = v.pages_vues; }
  for (const a of ajouts) { const j = jourDe(jourParis(a.created_at)); j.ajouts += a.quantite; if (a.visiteur) j.paniers.add(a.visiteur); }
  for (const f of coeurs) jourDe(jourParis(f.created_at)).favoris += 1;
  for (const c of commandes) {
    const j = jourDe(jourParis(c.created_at));
    if (!["annulee", "attente_paiement", "abandonnee"].includes(c.statut)) { j.demandes += 1; j.montant_demandes += Number(c.total); }
    if (VALIDEES.includes(c.statut)) j.ca += Number(c.total);
  }
  for (const a of abonnes) if (a.abonne) jourDe(jourParis(a.abonne_le)).abonnes += 1;

  // Vues des fiches produits, pages, sources… sur la période en cours --------------
  const pages = {}, sources = {}, appareils = {}, pays = {}, villes = {};
  const dansPeriode = (j) => j >= debutPeriode && j <= aujourdhui;
  for (const h of historique) if (dansPeriode(h.jour)) {
    for (const [c, n] of Object.entries(h.pages || {})) ajouter(pages, c, n);
    for (const [c, n] of Object.entries(h.referents || {})) ajouter(sources, c, n);
    for (const [c, n] of Object.entries(h.appareils || {})) ajouter(appareils, c, n);
    for (const [c, n] of Object.entries(h.pays || {})) ajouter(pays, c, n);
  }
  const mesure = (j) => dansPeriode(j) && !joursHisto.has(j);
  for (const p of vPages) {
    if (joursHisto.has(p.jour)) continue;
    if (p.chemin.startsWith("/boutique/")) jourDe(p.jour).vues_produits += p.vues;
    if (dansPeriode(p.jour)) ajouter(pages, p.chemin, p.vues);
  }
  for (const r of vRef) if (mesure(r.jour)) ajouter(sources, r.referent, r.visiteurs);
  for (const a of vApp) if (mesure(a.jour)) ajouter(appareils, a.appareil, a.visiteurs);
  for (const l of vLieux) if (mesure(l.jour)) { ajouter(pays, l.pays || "?", l.visiteurs); if (l.ville && l.pays === "FR") ajouter(villes, l.ville, l.visiteurs); }

  // Séries du graphique -----------------------------------------------------------
  // Le graphique commence à l'ouverture de la boutique tant qu'elle est récente (pas de mois vides)
  const premierJour = historique[0]?.jour || Object.keys(jours).sort()[0] || aujourdhui;
  const serie = [];
  if (parSemaine) {
    const debutSemaines = [debutGraphique, lundi(premierJour < ajouterJours(aujourdhui, -21) ? premierJour : ajouterJours(aujourdhui, -21))].sort()[1];
    for (let debut = debutSemaines; debut <= aujourdhui; debut = ajouterJours(debut, 7)) {
      serie.push(cumuler(Array.from({ length: 7 }, (_, i) => jours[ajouterJours(debut, i)]).filter(Boolean), { debut, fin: ajouterJours(debut, 6) }));
    }
  } else {
    const debutJours = [debutGraphique, [ajouterJours(premierJour, -1), ajouterJours(aujourdhui, -6)].sort()[0]].sort()[1];
    for (let j = debutJours; j <= aujourdhui; j = ajouterJours(j, 1)) serie.push(cumuler([jours[j]].filter(Boolean), { debut: j, fin: j }));
  }

  // Période en cours et période d'avant ---------------------------------------------
  const entre = (a, b) => cumuler(Object.values(jours).filter((x) => x.jour >= a && x.jour <= b), { debut: a, fin: b });
  const periode = entre(debutPeriode, aujourdhui);
  const avant = entre(debutAvant, ajouterJours(debutPeriode, -1));

  // Pièces : vues et ajouts au panier sur la période
  const vuesPieces = {};
  for (const [c, n] of Object.entries(pages)) if (c.startsWith("/boutique/")) ajouter(vuesPieces, c.slice(10), n);
  const ajoutsPieces = {};
  for (const a of ajouts) if (dansPeriode(jourParis(a.created_at))) ajouter(ajoutsPieces, a.slug, a.quantite);
  const coeursPieces = {};
  for (const f of coeurs) if (dansPeriode(jourParis(f.created_at))) ajouter(coeursPieces, f.slug);
  const slugs = [...new Set([...Object.keys(vuesPieces), ...Object.keys(ajoutsPieces), ...Object.keys(coeursPieces)])];
  const pieces = slugs
    .map((slug) => ({ slug, nom: nomProduit[slug] || slug, vues: vuesPieces[slug] || 0, ajouts: ajoutsPieces[slug] || 0, favoris: coeursPieces[slug] || 0 }))
    .sort((a, b) => b.ajouts * 3 + b.favoris * 2 + b.vues - (a.ajouts * 3 + a.favoris * 2 + a.vues))
    .slice(0, 6);

  // Records et jalons depuis l'ouverture ---------------------------------------------
  const tousJours = Object.values(jours).sort((a, b) => a.jour.localeCompare(b.jour));
  const ouverture = historique[0]?.jour || tousJours[0]?.jour || aujourdhui;
  const meilleur = tousJours.reduce((m, x) => (x.visiteurs > (m?.visiteurs || 0) ? x : m), null);
  const demandes = commandes.filter((c) => !["annulee", "attente_paiement", "abandonnee"].includes(c.statut));
  const records = {
    ouverture,
    jours_ouverture: ecartJours(ouverture, aujourdhui) + 1,
    visiteurs_total: tousJours.reduce((s, x) => s + x.visiteurs, 0),
    meilleur_jour: meilleur ? { jour: meilleur.jour, visiteurs: meilleur.visiteurs } : null,
    demandes_total: demandes.length,
    montant_demandes_total: Math.round(demandes.reduce((s, c) => s + Number(c.total), 0) * 100) / 100,
    pieces_demandees: demandes.reduce((s, c) => s + (c.lignes || []).reduce((t, l) => t + (Number(l.quantite) || 0), 0), 0),
    ca_valide_total: Math.round(commandes.filter((c) => VALIDEES.includes(c.statut)).reduce((s, c) => s + Number(c.total), 0) * 100) / 100,
    abonnes_total: abonnes.filter((a) => a.abonne).length,
    ajouts_total: ajouts.reduce((s, a) => s + a.quantite, 0),
    favoris_total: coeurs.length,
    pays_total: new Set(historique.flatMap((h) => Object.keys(h.pays || {})).concat(vLieux.map((l) => l.pays).filter(Boolean))).size,
  };

  // Fil des dernières bonnes nouvelles --------------------------------------------------
  const fil = [
    ...demandes.slice(0, 8).map((c) => ({ quand: c.created_at, type: "demande", texte: `${c.prenom || "Une cliente"} a envoyé une demande de commande`, montant: Number(c.total) })),
    ...abonnes.filter((a) => a.abonne).slice(0, 8).map((a) => ({ quand: a.abonne_le, type: "abonne", texte: `${a.prenom || "Une nouvelle personne"} s'est abonné·e à la lettre de l'atelier` })),
    ...coeurs.slice(0, 8).map((f) => ({ quand: f.created_at, type: "favori", texte: `${nomProduit[f.slug] || f.slug} a été mis en favori` })),
    ...ajouts.slice(0, 8).map((a) => ({ quand: a.created_at, type: "panier", texte: `${nomProduit[a.slug] || a.slug}${a.taille ? ` (${a.taille})` : ""} a rejoint un panier` })),
  ].sort((a, b) => b.quand.localeCompare(a.quand)).slice(0, 10);

  const totalSources = Object.values(sources).reduce((s, n) => s + n, 0);
  const totalAppareils = Object.values(appareils).reduce((s, n) => s + n, 0);
  return {
    granularite: parSemaine ? "semaine" : "jour",
    aujourdhui, debutPeriode, dureePeriode,
    serie, periode, avant,
    entonnoir: [
      { etape: "Visiteurs", valeur: periode.visiteurs },
      { etape: "Fiches produits vues", valeur: periode.vues_produits },
      { etape: "Paniers remplis", valeur: periode.paniers },
      { etape: "Demandes de commande", valeur: periode.demandes },
    ],
    sources: classer(sources, 6).map(({ cle, valeur }) => ({ nom: SOURCES[cle] ?? cle, valeur, part: totalSources ? valeur / totalSources : 0 })),
    appareils: classer(appareils, 3).map(({ cle, valeur }) => ({ nom: cle, valeur, part: totalAppareils ? valeur / totalAppareils : 0 })),
    pays: classer(pays, 6), villes: classer(villes, 6),
    pieces, records, fil,
  };
}

function cumuler(liste, base) {
  const paniers = new Set();
  const r = { ...base, visiteurs: 0, pages_vues: 0, vues_produits: 0, ajouts: 0, favoris: 0, demandes: 0, montant_demandes: 0, ca: 0, abonnes: 0 };
  for (const j of liste) {
    for (const k of ["visiteurs", "pages_vues", "vues_produits", "ajouts", "favoris", "demandes", "montant_demandes", "ca", "abonnes"]) r[k] += j[k];
    j.paniers.forEach((v) => paniers.add(`${j.jour}:${v}`));
  }
  r.paniers = paniers.size;
  r.montant_demandes = Math.round(r.montant_demandes * 100) / 100;
  r.ca = Math.round(r.ca * 100) / 100;
  return r;
}

// « Le mot de l'atelier » ---------------------------------------------------------------

const PRENOM = () => process.env.PRENOM_ATELIER || "Marie-Laure";
const euros = (n) => `${Number(n).toLocaleString("fr-FR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })} €`;

export function resumePourIA(t) {
  const p = t.periode, a = t.avant;
  const unite = t.granularite === "semaine" ? "les 4 dernières semaines" : "les 7 derniers jours";
  return {
    boutique: "Aubatifé, vêtements d'enfants (3 mois-6 ans) en velours côtelé, cousus main à la commande par une couturière. Boutique en ligne ouverte le " + t.records.ouverture + ".",
    jours_depuis_ouverture: t.records.jours_ouverture,
    periode: unite,
    cette_periode: { visiteurs: p.visiteurs, pages_vues: p.pages_vues, fiches_produits_vues: p.vues_produits, mises_en_favoris: p.favoris, ajouts_au_panier: p.ajouts, paniers_remplis: p.paniers, demandes_de_commande: p.demandes, montant_des_demandes: euros(p.montant_demandes), nouveaux_abonnes_lettre: p.abonnes },
    periode_precedente: a.visiteurs === 0 ? "la boutique n'était pas encore ouverte, pas de comparaison possible" : { visiteurs: a.visiteurs, fiches_produits_vues: a.vues_produits, ajouts_au_panier: a.ajouts, demandes_de_commande: a.demandes, nouveaux_abonnes_lettre: a.abonnes },
    depuis_ouverture: { ...t.records, pays_total: undefined, montant_demandes_total: euros(t.records.montant_demandes_total), ca_valide_total: euros(t.records.ca_valide_total) },
    pieces_qui_plaisent: t.pieces.map((x) => ({ piece: x.nom, vues: x.vues, favoris: x.favoris, ajouts_panier: x.ajouts })),
    d_ou_viennent_les_visiteurs: t.sources.map((s) => `${s.nom} ${Math.round(s.part * 100)} %`),
    appareils: t.appareils.map((s) => `${s.nom} ${Math.round(s.part * 100)} %`),
    pays: t.pays.map((x) => `${x.cle} ${x.valeur}`),
    remarque: "Une partie des visiteurs étrangers (États-Unis surtout) peut être des robots ou des aperçus de liens, n'en fais pas un argument.",
  };
}

function motDeSecours(t) {
  const p = t.periode, r = t.records;
  const date = (j) => new Date(`${j}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
  const reseaux = t.sources.filter((s) => ["Instagram", "Facebook"].includes(s.nom)).reduce((n, s) => n + s.valeur, 0);
  const mobile = t.appareils.find((x) => x.nom === "mobile");
  const vedette = t.pieces[0];
  const points = [
    r.demandes_total && `${r.demandes_total} demande${r.demandes_total > 1 ? "s" : ""} de commande depuis l'ouverture, pour ${euros(r.montant_demandes_total)}.`,
    p.favoris && `${p.favoris} cœur${p.favoris > 1 ? "s" : ""} posé${p.favoris > 1 ? "s" : ""} sur tes pièces : on les garde de côté pour plus tard !`,
    p.ajouts && `${p.ajouts} pièce${p.ajouts > 1 ? "s ont" : " a"} été ajoutée${p.ajouts > 1 ? "s" : ""} à un panier sur la période.`,
    vedette && `${vedette.nom} est la pièce la plus regardée : ${vedette.vues} vue${vedette.vues > 1 ? "s" : ""} de sa fiche.`,
    r.meilleur_jour && `Ta meilleure journée : ${r.meilleur_jour.visiteurs} visiteurs le ${date(r.meilleur_jour.jour)}.`,
    reseaux && `${reseaux} visiteur${reseaux > 1 ? "s sont arrivés" : " est arrivé"} directement depuis Instagram ou Facebook.`,
    r.abonnes_total && `${r.abonnes_total} personne${r.abonnes_total > 1 ? "s veulent" : " veut"} recevoir la lettre de l'atelier.`,
    mobile && mobile.part >= 0.4 && `${Math.round(mobile.part * 100)} % des visiteurs regardent tes créations sur leur téléphone.`,
  ].filter(Boolean);
  const idee = r.demandes_total
    ? "Envoie un petit mot aux personnes qui t'ont fait une demande pour les remercier : le bouche-à-oreille commence là."
    : vedette
    ? `Publie une photo ${vedette.nom.replace(/^(Le|La|Les) /, (m) => ({ "Le ": "du ", "La ": "de la ", "Les ": "des " })[m])} sur Instagram avec le lien direct vers sa fiche : c'est déjà ta pièce la plus regardée.`
    : reseaux < 5
      ? "Ajoute le lien aubatife.fr dans ta bio Instagram et sur ta page Facebook, pour qu'on trouve la boutique en un clic."
      : "Partage une photo d'une pièce portée sur Instagram, avec le lien direct vers sa fiche.";
  return {
    titre: r.jours_ouverture <= 30 ? `${r.visiteurs_total} visites en ${r.jours_ouverture} jours !` : `${p.visiteurs} visiteurs sur la période`,
    message: `${r.visiteurs_total} personnes sont déjà venues découvrir tes créations depuis le ${date(r.ouverture)}. Une boutique se fait connaître petit à petit : chaque visite compte, et celles-ci sont un très bon début.`,
    points: points.slice(0, 3),
    idee,
    ia: false,
  };
}

export async function motDeLAtelier(db, t, { regenerer = false, jetonOidc } = {}) {
  const cle = `${t.aujourdhui}:${t.granularite}`;
  if (!regenerer) {
    const { data } = await db.from("mots_atelier").select("contenu").eq("cle", cle).maybeSingle();
    if (data?.contenu) return data.contenu;
  }
  const jeton = process.env.AI_GATEWAY_API_KEY || jetonOidc || process.env.VERCEL_OIDC_TOKEN;
  if (!jeton) return motDeSecours(t);
  try {
    const res = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        model: process.env.MODELE_IA || "anthropic/claude-haiku-5.5",
        max_tokens: 700,
        temperature: 0.6,
        messages: [
          { role: "system", content: `Tu écris « le mot de l'atelier » en haut du tableau de bord de ${PRENOM()}, couturière qui vient d'ouvrir sa boutique en ligne. Tu la tutoies, avec chaleur et sincérité, comme une amie qui connaît le commerce. Ton but : qu'elle voie ce qui avance et qu'elle ait envie de continuer. Règles : n'utilise QUE les chiffres fournis, n'en invente aucun, ne calcule pas de pourcentage qui n'est pas donné ; si un chiffre est petit, mets-le en perspective (la boutique a quelques jours) sans mentir ni exagérer ; pas de jargon (pas de « conversion », « KPI », « trafic organique ») ; phrases courtes. Réponds uniquement par un objet JSON : {"titre": "6 mots maximum", "message": "2 phrases encourageantes et vraies", "points": ["3 observations concrètes, chacune avec un chiffre fourni, 20 mots max"], "idee": "1 action simple et concrète à faire cette semaine, 25 mots max, liée aux chiffres"}` },
          { role: "user", content: JSON.stringify(resumePourIA(t)) },
        ],
      }),
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text().catch(() => "")}`.slice(0, 300));
    const json = await res.json();
    const texte = json.choices?.[0]?.message?.content || "";
    const mot = JSON.parse(texte.slice(texte.indexOf("{"), texte.lastIndexOf("}") + 1));
    if (!mot.titre || !mot.message || !Array.isArray(mot.points)) throw new Error("Réponse incomplète");
    const contenu = { titre: String(mot.titre), message: String(mot.message), points: mot.points.slice(0, 3).map(String), idee: String(mot.idee || ""), ia: true };
    await db.from("mots_atelier").upsert({ cle, contenu, created_at: new Date().toISOString() });
    return contenu;
  } catch (e) {
    console.error("[tableau] mot de l'atelier :", e.message);
    return motDeSecours(t);
  }
}
