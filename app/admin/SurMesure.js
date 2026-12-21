"use client";

import { useState } from "react";
import { GUIDE_TAILLES } from "@/lib/produits";

const euros = (n) => `${Number(n).toFixed(2).replace(".", ",")} €`;
const dateHeure = (iso) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
const ONGLETS = [
  ["sur_mesure_a_valider", "À valider"],
  ["sur_mesure_precision", "Précision demandée"],
  ["attente_paiement", "Attente paiement"],
];
const BADGES = {
  sur_mesure_a_valider: ["À valider", "#f6e0b8", "#6a4510"],
  sur_mesure_precision: ["Précision demandée", "#dce3ee", "#2c3e5c"],
  attente_paiement: ["Attente paiement", "#e8ddf0", "#4b2e63"],
  payee: ["Payée → Commandes", "#e4ead6", "#3e4a22"],
  sur_mesure_refusee: ["Refusée", "#f3d9d3", "#7a2a1c"],
};

function repere(h) {
  const ref = GUIDE_TAILLES.map(([t, v]) => [t, parseInt(v, 10)]);
  let dessous = null, dessus = null;
  for (const x of ref) { if (x[1] <= h) dessous = x; if (x[1] >= h && !dessus) dessus = x; }
  if (dessous && dessous[1] === h) return `pile le ${dessous[0]} (${dessous[1]} cm)`;
  if (dessous && dessus) return `entre ${dessous[0]} (${dessous[1]} cm) et ${dessus[0]} (${dessus[1]} cm)`;
  return dessus ? `plus petit que le ${dessus[0]}` : `plus grand que le ${dessous?.[0]}`;
}

// Demandes sur mesure : à valider (avec le prix) → lien de paiement envoyé → payée, elle part dans le kanban Commandes.
export default function SurMesure({ commandes, api, majCommande, ouvrirCommande }) {
  const demandes = commandes.filter((c) => c.sur_mesure);
  const [onglet, setOnglet] = useState("sur_mesure_a_valider");
  const [ouverte, setOuverte] = useState(null);
  const [prix, setPrix] = useState("");
  const [message, setMessage] = useState("");
  const [envoi, setEnvoi] = useState(false);
  const [info, setInfo] = useState("");
  const [erreur, setErreur] = useState("");

  const liste = demandes.filter((c) => c.statut === onglet || c.id === ouverte);
  const c = demandes.find((x) => x.id === ouverte) || liste[0] || null;
  const choisir = (id) => { setOuverte(id); setPrix(""); setMessage(""); setInfo(""); setErreur(""); };

  async function agir(action) {
    if (!c) return;
    if (action === "refuser" && !window.confirm(`Refuser la demande de ${c.nom} ? Elle recevra un mail.`)) return;
    setEnvoi(true); setErreur(""); setInfo("");
    try {
      const r = await api("/api/admin/sur-mesure", { methode: "PATCH", corps: { id: c.id, action, prix: prix || c.lignes?.[0]?.prix_unitaire, message } });
      majCommande(c.id, r.commande);
      setOuverte(c.id); setPrix(""); setMessage("");
      const mail = r.mailEnvoye === false ? " (le mail n'est pas parti : vérifie Brevo)" : "";
      setInfo({
        valider: `Validée : lien de paiement envoyé à ${c.prenom || c.nom}${mail}.`,
        precision: `Précision demandée à ${c.prenom || c.nom}${mail}.`,
        refuser: `Demande refusée${mail}.`,
        relancer: `Relance envoyée${mail}.`,
        payee: "Paiement enregistré : la commande est dans le kanban, Nouvelles commandes.",
      }[action]);
    } catch (e) { setErreur(e.message); }
    setEnvoi(false);
  }

  const m = c?.sur_mesure || {};
  const l = c?.lignes?.[0] || {};
  const badge = c ? BADGES[c.statut] || [c.statut, "#eee", "#333"] : null;

  return (
    <>
      <div className="bo-titre"><h1>Sur mesure</h1></div>
      <p className="bo-gris" style={{ marginBottom: "1rem" }}>La cliente n&apos;a rien payé à l&apos;envoi. Quand tu valides avec un prix, elle reçoit un lien privé pour payer ; dès qu&apos;elle a payé, la commande arrive dans le kanban Commandes.</p>
      <div className="sm-onglets" role="tablist">
        {ONGLETS.map(([id, libelle]) => (
          <button key={id} role="tab" aria-selected={onglet === id} className={onglet === id ? "actif" : ""}
            onClick={() => { setOnglet(id); const p = demandes.find((x) => x.statut === id); choisir(p ? p.id : null); }}>
            {libelle} · {demandes.filter((x) => x.statut === id).length}
          </button>
        ))}
      </div>

      <div className="sm-grille">
        <div className="sm-liste">
          {liste.length === 0 && <p className="bo-gris">Rien ici pour l&apos;instant.</p>}
          {liste.map((x) => (
            <button key={x.id} type="button" className={c?.id === x.id ? "actif" : ""} onClick={() => choisir(x.id)}>
              <span className="sm-ligne-haut"><strong>#{x.numero} · {x.nom}</strong><span className="bo-gris">{dateHeure(x.created_at)}</span></span>
              <span className="bo-gris">{x.lignes?.[0]?.nom} · {x.sur_mesure?.hauteur} cm</span>
            </button>
          ))}
        </div>

        {c && (
          <section className="sm-detail" aria-label="Détail de la demande">
            <div className="sm-ligne-haut" style={{ flexWrap: "wrap", alignItems: "center" }}>
              <div>
                <h2>#{c.numero} · {c.nom}</h2>
                <p className="bo-gris">{l.nom} · qté {l.quantite} · reçue le {dateHeure(c.created_at)} · {c.email}</p>
              </div>
              <span style={{ padding: "4px 12px", borderRadius: 14, fontSize: 14, fontWeight: 700, background: badge[1], color: badge[2] }}>{badge[0]}</span>
            </div>
            <div className="sm-mesures">
              <div><span className="bo-gris">Hauteur enfant</span><strong>{m.hauteur} cm</strong></div>
              <div><span className="bo-gris">Tour de poitrine</span><strong>{m.poitrine} cm</strong></div>
              <div><span className="bo-gris">Longueur souhaitée</span><strong>{m.longueur ? `${m.longueur} cm` : "—"}</strong></div>
            </div>
            <p><strong>Repère :</strong> {repere(Number(m.hauteur))}.</p>
            {m.precision && <p className="sm-citation">« {m.precision} »</p>}

            {["sur_mesure_a_valider", "sur_mesure_precision"].includes(c.statut) && (
              <>
                {c.statut === "sur_mesure_precision" && <p className="sm-citation">Précision demandée{c.sur_mesure_message ? ` : « ${c.sur_mesure_message} »` : ""}. Valide quand tu as sa réponse.</p>}
                <div className="sm-champs">
                  <label className="sm-prix">Prix de la pièce *
                    <input inputMode="decimal" value={prix} onChange={(e) => setPrix(e.target.value)} placeholder={String(l.prix_unitaire ?? "")} />
                  </label>
                  <label className="sm-message">Message à la cliente (facultatif)
                    <textarea rows={2} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ex. : je rallonge les manches de 2 cm comme demandé" />
                  </label>
                </div>
                <p className="bo-gris">Prix vide = prix catalogue ({euros(l.prix_unitaire || 0)}). La livraison s&apos;ajoute au paiement.</p>
                <div className="sm-actions">
                  <button className="sm-principal" disabled={envoi} onClick={() => agir("valider")}>Valider et envoyer le lien de paiement</button>
                  {c.statut === "sur_mesure_a_valider" && <button disabled={envoi} onClick={() => agir("precision")}>Demander une précision</button>}
                  <button className="sm-refus" disabled={envoi} onClick={() => agir("refuser")}>Refuser</button>
                </div>
              </>
            )}

            {c.statut === "attente_paiement" && (
              <>
                <div className="sm-produit">
                  <span className="bo-gris" style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.04em" }}>PIÈCE PRIVÉE · LIEN ENVOYÉ</span>
                  <strong>{l.nom} – sur mesure {c.prenom} #{c.numero}</strong>
                  <span>{euros(l.prix_unitaire)} × {l.quantite} + livraison = {euros(c.total)}</span>
                  <a href={`/sur-mesure/${c.jeton_paiement}`} target="_blank" rel="noreferrer">/sur-mesure/{c.jeton_paiement}</a>
                </div>
                <p className="bo-gris">Dès que la cliente paie, la commande part toute seule dans le kanban Commandes (Nouvelles commandes) et ce lien ne sert plus.</p>
                <div className="sm-actions">
                  <button disabled={envoi} onClick={() => agir("relancer")}>Relancer la cliente</button>
                  <button disabled={envoi} onClick={() => agir("payee")}>Paiement reçu autrement</button>
                  <button className="sm-refus" disabled={envoi} onClick={() => agir("refuser")}>Annuler</button>
                </div>
              </>
            )}

            {c.statut === "payee" && (
              <p className="sm-ok">Payée : la commande est dans le kanban. <button className="bouton-texte lien-souligne" onClick={() => ouvrirCommande(c.id)}>Ouvrir la commande</button></p>
            )}
            {info && <p className="sm-ok" role="status">{info}</p>}
            {erreur && <p className="sm-erreur" role="alert">{erreur}</p>}
          </section>
        )}
      </div>
    </>
  );
}
