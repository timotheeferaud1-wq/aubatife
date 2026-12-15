"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { lirePanier, ecrirePanier } from "@/lib/panier";
import { prix } from "@/lib/produits";
import { Connexion } from "@/app/compte/EspaceClient";

const VIDE = { prenom: "", nom: "", email: "", telephone: "", adresse_rue: "", adresse_complement: "", code_postal: "", ville: "", message: "" };

export default function PanierClient({ produits, paiementEnLigne = false }) {
  const [lignes, setLignes] = useState(null);
  const [client, setClient] = useState(VIDE);
  const [connecte, setConnecte] = useState(false);
  const [etat, setEtat] = useState({ envoi: false, erreur: "", numero: null, compte: null, email: "" });
  const [annule, setAnnule] = useState(false);
  // Fenêtre de validation : null (fermée), "choix" (se connecter ou continuer sans compte), "formulaire"
  const [etape, setEtape] = useState(null);
  useEffect(() => setLignes(lirePanier()), []);
  // Retour depuis Stripe sans payer : le panier est gardé
  useEffect(() => setAnnule(new URLSearchParams(window.location.search).get("paiement") === "annule"), []);

  // Cliente connectée : ses coordonnées sont pré-remplies
  useEffect(() => {
    fetch("/api/compte").then((r) => r.json()).then(({ client: c }) => {
      if (!c) return;
      setConnecte(true);
      setClient((x) => ({ ...x, ...Object.fromEntries(Object.keys(VIDE).filter((k) => k !== "message" && c[k]).map((k) => [k, c[k]])) }));
      // Retour de la page de connexion lancée depuis « Valider ma commande » : on ouvre la vérification
      try {
        if (sessionStorage.getItem("aubatife-valider")) { sessionStorage.removeItem("aubatife-valider"); setEtape("formulaire"); }
      } catch {}
    }).catch(() => {});
  }, []);

  // Fenêtre ouverte : Échap pour fermer, page derrière figée
  useEffect(() => {
    if (!etape) return;
    const echap = (e) => { if (e.key === "Escape") setEtape(null); };
    document.addEventListener("keydown", echap);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", echap); document.body.style.overflow = ""; };
  }, [etape]);

  const valider = () => setEtape(connecte ? "formulaire" : "choix");
  const seConnecter = () => setEtape("connexion");
  // Connectée depuis la fenêtre : on récupère ses coordonnées et on passe à la vérification
  const apresConnexion = async () => {
    const { client: c } = await fetch("/api/compte", { cache: "no-store" }).then((r) => r.json()).catch(() => ({}));
    if (c) {
      setConnecte(true);
      setClient((x) => ({ ...x, ...Object.fromEntries(Object.keys(VIDE).filter((k) => k !== "message" && c[k]).map((k) => [k, c[k]])) }));
    }
    setEtape("formulaire");
  };

  function changer(i, delta) {
    const suivantes = lignes
      .map((l, j) => (j === i ? { ...l, quantite: l.quantite + delta } : l))
      .filter((l) => l.quantite > 0);
    setLignes(suivantes);
    ecrirePanier(suivantes);
  }

  async function commander(e) {
    e.preventDefault();
    const manque = !client.prenom.trim() || !client.nom.trim() || !/^\S+@\S+\.\S+$/.test(client.email)
      || (client.telephone.trim() && client.telephone.replace(/\D/g, "").length < 10) || !client.adresse_rue.trim() || !/^\d{5}$/.test(client.code_postal.trim()) || !client.ville.trim();
    if (manque) {
      return setEtat({ ...etat, erreur: "Merci de remplir tous les champs obligatoires (le code postal contient 5 chiffres, le téléphone 10 chiffres s'il est indiqué)." });
    }
    setEtat({ ...etat, envoi: true, erreur: "" });
    const res = await fetch("/api/commande", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...client, lignes }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setEtat({ ...etat, envoi: false, erreur: json.erreur || "La commande n'a pas pu être envoyée. Réessayez, ou écrivez-moi à contact@aubatife.fr." });
    // Paiement en ligne : direction la page de paiement sécurisée Stripe (le panier est vidé au retour)
    if (json.url) { window.location.href = json.url; return; }
    ecrirePanier([]);
    setLignes([]);
    setEtape(null);
    setEtat({ envoi: false, erreur: "", numero: json.numero, compte: json.compte, email: json.email });
  }

  if (lignes === null) return <main className="page" />;

  if (etat.numero) {
    return (
      <main className="page page-etroite merci-demande">
        <span className="merci-etoile" aria-hidden="true">✶</span>
        <p className="merci-manuscrit">Merci !</p>
        <h1>Nous revenons vers vous au sujet de votre commande.</h1>
        <div className="merci-carte">
          <p>
            Votre commande n° <strong>{etat.numero}</strong> est bien envoyée. Un récapitulatif vient de partir dans
            votre boîte mail (pensez à regarder les indésirables).
          </p>
          <p>Je vous réponds sous 48&nbsp;heures pour confirmer les détails et convenir ensemble du paiement.</p>
        </div>
        {etat.compte && !etat.compte.active && !connecte && (
          <div className="merci-carte merci-compte">
            <p><strong>Votre espace client est prêt.</strong> Activez-le pour suivre votre commande : un code vous sera envoyé par e-mail, puis vous choisirez votre mot de passe.</p>
            <Link href={`/compte?email=${encodeURIComponent(etat.email)}`} className="bouton bouton-plein">Activer mon espace client</Link>
          </div>
        )}
        {(connecte || etat.compte?.active) && (
          <Link href="/compte" className="bouton bouton-plein">Suivre ma commande dans mon espace</Link>
        )}
        <Link href="/boutique" className="bouton bouton-clair">Retour à la boutique</Link>
      </main>
    );
  }

  const detail = lignes.map((l) => ({ ...l, p: produits.find((x) => x.slug === l.slug) })).filter((l) => l.p);
  const total = detail.reduce((s, l) => s + l.p.prix * l.quantite, 0);
  const maj = (cle) => (e) => setClient({ ...client, [cle]: e.target.value });

  return (
    <main className="page page-etroite">
      <h1>Panier</h1>
      {annule && detail.length > 0 && <p className="ess-erreur">Le paiement n&apos;a pas été effectué. Votre panier est toujours là : vous pouvez réessayer quand vous voulez.</p>}
      {detail.length === 0 ? (
        <div className="vide">
          <p>Votre panier est vide.</p>
          <Link href="/boutique" className="bouton">Découvrir la boutique</Link>
        </div>
      ) : (
        <>
          <ul className="panier">
            {detail.map((l, i) => (
              <li key={`${l.slug}-${l.taille}`}>
                <div className="panier-image"><img src={l.p.images[0]} alt="" /></div>
                <div className="panier-info">
                  <Link href={`/boutique/${l.slug}`}>{l.p.nomComplet}</Link>
                  <span className="note">{l.taille}</span>
                </div>
                <div className="quantite">
                  <button onClick={() => changer(i, -1)} aria-label="Retirer un">−</button>
                  <span>{l.quantite}</span>
                  <button onClick={() => changer(i, 1)} aria-label="Ajouter un">+</button>
                </div>
                <span>{prix(l.p.prix * l.quantite)}</span>
              </li>
            ))}
          </ul>
          <div className="panier-total">
            <span>Total</span>
            <strong>{prix(total)}</strong>
          </div>
          <p className="panier-port">Frais de port inclus</p>

          <button className="bouton bouton-plein panier-valider" onClick={valider}>Valider ma commande · {prix(total)}</button>

          {etape && (
            <div className="commande-voile" onClick={(e) => { if (e.target === e.currentTarget) setEtape(null); }}>
              <div className="commande-fenetre" role="dialog" aria-modal="true" aria-labelledby={etape === "connexion" ? "fenetre-titre" : "commande-titre"}>
                <button className="commande-fermer" onClick={() => setEtape(null)} aria-label="Fermer">×</button>

                {etape === "choix" && (
                  <>
                    <h2 id="commande-titre">Valider ma commande</h2>
                    <div className="commande-choix">
                      <div className="commande-option">
                        <h3>Déjà cliente ?</h3>
                        <p>Connectez-vous : vos coordonnées seront déjà remplies, vous n&apos;aurez qu&apos;à les vérifier.</p>
                        <button className="bouton bouton-plein" onClick={seConnecter} autoFocus>Se connecter</button>
                      </div>
                      <div className="commande-option">
                        <h3>Pas encore de compte ?</h3>
                        <p>Indiquez simplement votre adresse de livraison. Un espace client sera créé avec votre e-mail pour suivre votre commande.</p>
                        <button className="bouton bouton-clair" onClick={() => setEtape("formulaire")}>Continuer sans compte</button>
                      </div>
                    </div>
                  </>
                )}

                {etape === "connexion" && (
                  <>
                    <button type="button" className="lien-souligne bouton-texte commande-retour" onClick={() => setEtape("choix")}>← Retour</button>
                    <Connexion enFenetre onConnecte={apresConnexion} />
                  </>
                )}

                {etape === "formulaire" && (
                  <form className="formulaire commande" onSubmit={commander}>
                    <h2 id="commande-titre">{connecte ? "Vérifiez vos informations" : "Vos coordonnées"}</h2>
                    {connecte
                      ? <p className="note">Voici les informations de votre compte. Vérifiez que tout est juste avant de valider : vous pouvez corriger chaque champ ici.</p>
                      : <button type="button" className="lien-souligne bouton-texte commande-retour" onClick={() => setEtape("choix")}>← Retour</button>}
                    <div className="champs-duo">
                      <label>Prénom *<input autoComplete="given-name" value={client.prenom} onChange={maj("prenom")} placeholder="Camille" autoFocus={!connecte} /></label>
                      <label>Nom *<input autoComplete="family-name" value={client.nom} onChange={maj("nom")} placeholder="Martin" /></label>
                    </div>
                    <div className="champs-duo">
                      <label>E-mail *<input type="email" autoComplete="email" value={client.email} onChange={maj("email")} placeholder="camille@exemple.fr" readOnly={connecte} /></label>
                      <label>Téléphone (facultatif)<input type="tel" autoComplete="tel" value={client.telephone} onChange={maj("telephone")} placeholder="06 12 34 56 78" /></label>
                    </div>
                    <h3 className="formulaire-sous-titre">Adresse de livraison</h3>
                    <label>Numéro et voie *<input autoComplete="address-line1" value={client.adresse_rue} onChange={maj("adresse_rue")} placeholder="12 rue des Lilas" /></label>
                    <label>Complément (bâtiment, étage, digicode…)<input autoComplete="address-line2" value={client.adresse_complement} onChange={maj("adresse_complement")} placeholder="Bât. B, 3e étage" /></label>
                    <div className="champs-duo champs-cp">
                      <label>Code postal *<input inputMode="numeric" autoComplete="postal-code" maxLength={5} value={client.code_postal} onChange={maj("code_postal")} placeholder="75011" /></label>
                      <label>Ville *<input autoComplete="address-level2" value={client.ville} onChange={maj("ville")} placeholder="Paris" /></label>
                    </div>
                    <label>Message supplémentaire (facultatif)<textarea rows={2} value={client.message} onChange={maj("message")} placeholder="C'est pour un cadeau de naissance…" /></label>
                    {paiementEnLigne
                      ? <p className="note">Vous réglez ensuite par carte sur la page de paiement sécurisée Stripe. Votre commande part en couture dès le paiement validé.</p>
                      : <p className="note">Rien n&apos;est débité maintenant : je vous recontacte par e-mail pour confirmer et convenir ensemble du paiement.</p>}
                    {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
                    <button className="bouton bouton-plein" disabled={etat.envoi}>{etat.envoi
                      ? (paiementEnLigne ? "Ouverture du paiement…" : "Envoi…")
                      : paiementEnLigne ? `${connecte ? "Tout est juste, payer" : "Payer"} ${prix(total)}` : `Envoyer ma commande · ${prix(total)}`}</button>
                  </form>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </main>
  );
}
