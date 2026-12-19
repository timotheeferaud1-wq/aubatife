"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import EnteteFenetre from "@/app/components/EnteteFenetre";
import { detailCommande } from "@/lib/site";

const STATUTS = {
  nouvelle: ["Demande reçue", "L'atelier te recontacte sous 48 heures."],
  payee: ["Commande payée", "Ta commande est confirmée : elle va bientôt passer à l'atelier."],
  preparation: ["En cours de création", "Ta pièce est en train d'être cousue à l'atelier."],
  expediee: ["En route", "Ton colis a été remis au transporteur."],
  livree: ["Livrée", "Ta commande est arrivée. Merci !"],
  annulee: ["Annulée", "Cette commande a été annulée."],
};
const euros = (n) => Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const date = (d) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

async function appel(url, corps, methode = "POST") {
  const res = await fetch(url, { method: methode, headers: { "Content-Type": "application/json" }, body: corps ? JSON.stringify(corps) : undefined });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.erreur || "Une erreur est survenue.");
  return json;
}

/* ---------------- Connexion en deux temps ---------------- */

export function Connexion({ onConnecte, emailInitial, enFenetre = false, onRetour, onFermer }) {
  // etape : email → mot_de_passe (compte déjà activé) ou code (première fois / oubli) → nouveau_mot_de_passe
  const [etape, setEtape] = useState("email");
  const [email, setEmail] = useState(emailInitial || "");
  const [motDePasse, setMotDePasse] = useState("");
  const [code, setCode] = useState("");
  const [nouveau, setNouveau] = useState({ a: "", b: "" });
  const [lettre, setLettre] = useState(false);
  const [etat, setEtat] = useState({ envoi: false, erreur: "", info: "" });

  const lancer = async (fn) => {
    setEtat({ envoi: true, erreur: "", info: "" });
    try { await fn(); setEtat((e) => ({ ...e, envoi: false })); }
    catch (err) { setEtat({ envoi: false, erreur: err.message, info: "" }); }
  };

  const demanderCode = (oubli = false) => lancer(async () => {
    const r = await appel("/api/compte/code", { email, oubli });
    setEtape(r.etape);
    if (r.etape === "code") setEtat({ envoi: false, erreur: "", info: `Un code à 6 chiffres vient d'être envoyé à ${email}.` });
  });

  return (
    <Enveloppe enFenetre={enFenetre}>
      {enFenetre
        ? <EnteteFenetre id="fenetre-titre" titre={etape === "nouveau_mot_de_passe" ? "Votre mot de passe" : "Se connecter"} onRetour={onRetour} onFermer={onFermer} />
        : <h1>{etape === "nouveau_mot_de_passe" ? "Choisissez votre mot de passe" : "Mon espace client"}</h1>}

      {etape === "email" && (
        <form className="formulaire" onSubmit={(e) => { e.preventDefault(); demanderCode(false); }}>
          <p className="sous-titre">Indiquez votre e-mail. Si c&apos;est votre première connexion, vous recevrez un code pour activer votre compte.</p>
          <label>E-mail<input type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="camille@exemple.fr" /></label>
          {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
          <button className="bouton bouton-plein" disabled={etat.envoi}>{etat.envoi ? "…" : "Continuer"}</button>
        </form>
      )}

      {etape === "mot_de_passe" && (
        <form className="formulaire" onSubmit={(e) => { e.preventDefault(); lancer(async () => { await appel("/api/compte/connexion", { email, motDePasse }); onConnecte(); }); }}>
          <p className="sous-titre">{email} · <button type="button" className="lien-souligne bouton-texte" onClick={() => setEtape("email")}>changer</button></p>
          <label>Mot de passe<input type="password" autoComplete="current-password" autoFocus value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} /></label>
          {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
          <button className="bouton bouton-plein" disabled={etat.envoi}>{etat.envoi ? "…" : "Se connecter"}</button>
          <button type="button" className="lien-souligne bouton-texte" onClick={() => demanderCode(true)}>Mot de passe oublié ? Recevoir un code par e-mail</button>
        </form>
      )}

      {etape === "code" && (
        <form className="formulaire" onSubmit={(e) => { e.preventDefault(); lancer(async () => { const r = await appel("/api/compte/verifier", { email, code }); setEtape(r.etape); }); }}>
          {etat.info && <p className="sous-titre">{etat.info}</p>}
          <label>Code reçu par e-mail
            <input className="champ-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="••••••" />
          </label>
          {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
          <button className="bouton bouton-plein" disabled={etat.envoi || code.length !== 6}>{etat.envoi ? "…" : "Valider le code"}</button>
          <p className="note">Rien reçu ? Regardez dans les indésirables, ou <button type="button" className="lien-souligne bouton-texte" onClick={() => demanderCode(true)}>renvoyez un code</button>.</p>
        </form>
      )}

      {etape === "nouveau_mot_de_passe" && (
        <form className="formulaire" onSubmit={(e) => {
          e.preventDefault();
          if (nouveau.a.length < 8) return setEtat({ envoi: false, erreur: "Au moins 8 caractères.", info: "" });
          if (nouveau.a !== nouveau.b) return setEtat({ envoi: false, erreur: "Les deux mots de passe ne sont pas identiques.", info: "" });
          lancer(async () => { await appel("/api/compte/mot-de-passe", { motDePasse: nouveau.a, newsletter: lettre }); onConnecte(); });
        }}>
          <p className="sous-titre">Votre adresse est vérifiée ✓ Choisissez le mot de passe que vous utiliserez pour vos prochaines connexions.</p>
          <label>Mot de passe (8 caractères minimum)<input type="password" autoComplete="new-password" autoFocus value={nouveau.a} onChange={(e) => setNouveau({ ...nouveau, a: e.target.value })} /></label>
          <label>Confirmez le mot de passe<input type="password" autoComplete="new-password" value={nouveau.b} onChange={(e) => setNouveau({ ...nouveau, b: e.target.value })} /></label>
          <label className="case-a-cocher">
            <input type="checkbox" checked={lettre} onChange={(e) => setLettre(e.target.checked)} />
            <span>Je veux être prévenu·e des nouvelles collections et des ventes privées (la lettre de l&apos;atelier, une fois par mois, désinscription en un clic).</span>
          </label>
          {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
          <button className="bouton bouton-plein" disabled={etat.envoi}>{etat.envoi ? "…" : "Enregistrer et accéder à mon espace"}</button>
        </form>
      )}
    </Enveloppe>
  );
}

// Page entière, ou contenu d'une fenêtre (icône profil, validation du panier)
function Enveloppe({ enFenetre, children }) {
  return enFenetre ? <div className="compte connexion-en-fenetre">{children}</div> : <main className="page page-etroite compte">{children}</main>;
}

/* ---------------- Espace connecté ---------------- */

function Commandes({ commandes }) {
  if (!commandes.length) {
    return <div className="vide"><p>Pas encore de commande.</p><Link href="/boutique" className="bouton">Découvrir la boutique</Link></div>;
  }
  return (
    <ul className="compte-commandes">
      {commandes.map((c) => {
        const [libelle, detail] = STATUTS[c.statut] || ["", ""];
        return (
          <li key={c.numero} className="compte-carte">
            <div className="compte-carte-haut">
              <strong>N° {c.numero}</strong>
              <span className={`compte-statut statut-${c.statut}`}>{libelle}</span>
            </div>
            <p className="note">Commandée le {date(c.created_at)}{["payee", "preparation"].includes(c.statut) && c.date_livraison_prevue ? ` · livraison prévue vers le ${date(c.date_livraison_prevue)}` : ""}</p>
            <p>{detail}</p>
            {c.statut === "expediee" && c.numero_suivi && <p>Numéro de suivi : <strong>{c.numero_suivi}</strong></p>}
            <ul className="compte-lignes">
              {(c.lignes || []).map((l, i) => <li key={i}>{l.quantite} × {l.nom} · {l.taille}</li>)}
            </ul>
            <p className="compte-total">{euros(c.total)}{detailCommande(c).livraison > 0 && <span className="note"> · dont {euros(detailCommande(c).livraison)} de livraison</span>}</p>
          </li>
        );
      })}
    </ul>
  );
}

function Informations({ client, onMaj }) {
  const [f, setF] = useState(() => Object.fromEntries(["prenom", "nom", "telephone", "adresse_rue", "adresse_complement", "code_postal", "ville"].map((k) => [k, client[k] || ""])));
  const [etat, setEtat] = useState("");
  const maj = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form className="formulaire" onSubmit={async (e) => {
      e.preventDefault(); setEtat("…");
      try { await appel("/api/compte", f, "PATCH"); setEtat("Enregistré ✓"); onMaj(); } catch (err) { setEtat(err.message); }
    }}>
      <p className="note">E-mail : {client.email}</p>
      <div className="champs-duo">
        <label>Prénom<input value={f.prenom} onChange={maj("prenom")} /></label>
        <label>Nom<input value={f.nom} onChange={maj("nom")} /></label>
      </div>
      <label>Téléphone<input type="tel" value={f.telephone} onChange={maj("telephone")} /></label>
      <label>Numéro et voie<input value={f.adresse_rue} onChange={maj("adresse_rue")} /></label>
      <label>Complément<input value={f.adresse_complement} onChange={maj("adresse_complement")} /></label>
      <div className="champs-duo champs-cp">
        <label>Code postal<input inputMode="numeric" maxLength={5} value={f.code_postal} onChange={maj("code_postal")} /></label>
        <label>Ville<input value={f.ville} onChange={maj("ville")} /></label>
      </div>
      {etat && <p className="message-etat">{etat}</p>}
      <button className="bouton bouton-plein">Enregistrer</button>
    </form>
  );
}

function Lettre({ abonne: initial }) {
  const [abonne, setAbonne] = useState(!!initial);
  const [etat, setEtat] = useState("");
  const basculer = async (valeur) => {
    setAbonne(valeur); setEtat("…");
    try { await appel("/api/compte", { newsletter: valeur }, "PATCH"); setEtat(valeur ? "Inscription enregistrée ✓" : "Désinscription enregistrée ✓"); }
    catch (err) { setAbonne(!valeur); setEtat(err.message); }
  };
  return (
    <section className="formulaire">
      <h2>La lettre de l&apos;atelier</h2>
      <label className="case-a-cocher">
        <input type="checkbox" checked={abonne} onChange={(e) => basculer(e.target.checked)} />
        <span>Recevoir les nouvelles collections, les ventes privées et les coulisses, une fois par mois.</span>
      </label>
      {etat && <p className="message-etat">{etat}</p>}
    </section>
  );
}

function Reglages({ client, onDeconnecte }) {
  const [mdp, setMdp] = useState({ a: "", b: "" });
  const [etatMdp, setEtatMdp] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const [erreur, setErreur] = useState("");

  return (
    <div className="compte-reglages">
      <Lettre abonne={client.newsletter} />
      <form className="formulaire" onSubmit={async (e) => {
        e.preventDefault();
        if (mdp.a.length < 8) return setEtatMdp("Au moins 8 caractères.");
        if (mdp.a !== mdp.b) return setEtatMdp("Les deux mots de passe ne sont pas identiques.");
        try { await appel("/api/compte/mot-de-passe", { motDePasse: mdp.a }); setEtatMdp("Mot de passe modifié ✓"); setMdp({ a: "", b: "" }); }
        catch (err) { setEtatMdp(err.message); }
      }}>
        <h2>Changer de mot de passe</h2>
        <label>Nouveau mot de passe<input type="password" autoComplete="new-password" value={mdp.a} onChange={(e) => setMdp({ ...mdp, a: e.target.value })} /></label>
        <label>Confirmation<input type="password" autoComplete="new-password" value={mdp.b} onChange={(e) => setMdp({ ...mdp, b: e.target.value })} /></label>
        {etatMdp && <p className="message-etat">{etatMdp}</p>}
        <button className="bouton">Modifier</button>
      </form>

      <section className="compte-danger">
        <h2>Supprimer mon compte</h2>
        <p className="note">Ton compte sera désactivé : tu ne pourras plus t&apos;y connecter. L&apos;historique de tes commandes est conservé par l&apos;atelier pour la facturation.</p>
        {!ouvert ? (
          <button className="bouton bouton-clair" onClick={() => setOuvert(true)}>Supprimer mon compte…</button>
        ) : (
          <form className="formulaire" onSubmit={async (e) => {
            e.preventDefault(); setErreur("");
            try { await appel("/api/compte/desactiver", { confirmation }); onDeconnecte(); } catch (err) { setErreur(err.message); }
          }}>
            <label>Écris <strong>SUPPRIMER</strong> pour confirmer<input value={confirmation} onChange={(e) => setConfirmation(e.target.value)} /></label>
            {erreur && <p className="ess-erreur">{erreur}</p>}
            <div className="admin-ligne">
              <button className="bouton bouton-danger" disabled={confirmation !== "SUPPRIMER"}>Supprimer définitivement</button>
              <button type="button" className="lien-souligne bouton-texte" onClick={() => { setOuvert(false); setConfirmation(""); }}>Annuler</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

export default function EspaceClient() {
  const params = useSearchParams();
  const [donnees, setDonnees] = useState(undefined);
  const [onglet, setOnglet] = useState("commandes");

  const charger = useCallback(() => fetch("/api/compte", { cache: "no-store" }).then((r) => r.json()).then(setDonnees).catch(() => setDonnees({ client: null })), []);
  useEffect(() => { charger(); }, [charger]);

  // Après connexion depuis une autre page (ex. « Me connecter » des favoris), on y retourne
  useEffect(() => {
    const retour = params.get("retour");
    if (donnees?.client && retour && /^\/[a-z0-9/-]*$/i.test(retour)) window.location.href = retour;
  }, [donnees, params]);

  if (donnees === undefined) return <main className="page page-etroite" />;
  if (!donnees.client) return <Connexion emailInitial={params.get("email")} onConnecte={charger} />;

  const { client, commandes } = donnees;
  const deconnecter = async () => { await appel("/api/compte/deconnexion").catch(() => {}); setDonnees({ client: null }); };

  return (
    <main className="page page-etroite compte">
      <h1>Bonjour{client.prenom ? ` ${client.prenom}` : ""} !</h1>
      <p className="sous-titre">{client.email} · <button className="lien-souligne bouton-texte" onClick={deconnecter}>Se déconnecter</button></p>
      <nav className="compte-onglets">
        {[["commandes", "Mes commandes"], ["infos", "Mes informations"], ["reglages", "Réglages"]].map(([id, l]) => (
          <button key={id} className={onglet === id ? "actif" : ""} onClick={() => setOnglet(id)}>{l}</button>
        ))}
      </nav>
      {onglet === "commandes" && <Commandes commandes={commandes} />}
      {onglet === "infos" && <Informations client={client} onMaj={charger} />}
      {onglet === "reglages" && <Reglages client={client} onDeconnecte={() => setDonnees({ client: null })} />}
    </main>
  );
}
