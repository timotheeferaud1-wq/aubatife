"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { lirePanier, ecrirePanier } from "@/lib/panier";
import { prix } from "@/lib/produits";

const VIDE = { prenom: "", nom: "", email: "", telephone: "", adresse_rue: "", adresse_complement: "", code_postal: "", ville: "", message: "" };

export default function PanierClient({ produits, paiementEnLigne = false }) {
  const [lignes, setLignes] = useState(null);
  const [client, setClient] = useState(VIDE);
  const [connecte, setConnecte] = useState(false);
  const [etat, setEtat] = useState({ envoi: false, erreur: "", numero: null, compte: null, email: "" });
  const [annule, setAnnule] = useState(false);
  useEffect(() => setLignes(lirePanier()), []);
  // Retour depuis Stripe sans payer : le panier est gardé
  useEffect(() => setAnnule(new URLSearchParams(window.location.search).get("paiement") === "annule"), []);

  // Cliente connectée : ses coordonnées sont pré-remplies
  useEffect(() => {
    fetch("/api/compte").then((r) => r.json()).then(({ client: c }) => {
      if (!c) return;
      setConnecte(true);
      setClient((x) => ({ ...x, ...Object.fromEntries(Object.keys(VIDE).filter((k) => k !== "message" && c[k]).map((k) => [k, c[k]])) }));
    }).catch(() => {});
  }, []);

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
      || client.telephone.replace(/\D/g, "").length < 10 || !client.adresse_rue.trim() || !/^\d{5}$/.test(client.code_postal.trim()) || !client.ville.trim();
    if (manque) {
      return setEtat({ ...etat, erreur: "Merci de remplir tous les champs obligatoires (le code postal contient 5 chiffres)." });
    }
    setEtat({ ...etat, envoi: true, erreur: "" });
    const res = await fetch("/api/commande", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...client, lignes }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setEtat({ ...etat, envoi: false, erreur: json.erreur || "La demande n'a pas pu être envoyée. Réessaie, ou écris-moi à contact@aubatife.fr." });
    // Paiement en ligne : direction la page de paiement sécurisée Stripe (le panier est vidé au retour)
    if (json.url) { window.location.href = json.url; return; }
    ecrirePanier([]);
    setLignes([]);
    setEtat({ envoi: false, erreur: "", numero: json.numero, compte: json.compte, email: json.email });
  }

  if (lignes === null) return <main className="page" />;

  if (etat.numero) {
    return (
      <main className="page page-etroite merci-demande">
        <span className="merci-etoile" aria-hidden="true">✶</span>
        <p className="merci-manuscrit">Merci !</p>
        <h1>Nous reviendrons vers toi au sujet de ta demande de commande.</h1>
        <div className="merci-carte">
          <p>
            Ta demande n° <strong>{etat.numero}</strong> est bien envoyée. Un récapitulatif vient de partir dans
            ta boîte mail (pense à regarder les indésirables).
          </p>
          <p>Notre équipe te répondra sous 48&nbsp;heures pour confirmer les détails et convenir ensemble du paiement.</p>
        </div>
        {etat.compte && !etat.compte.active && !connecte && (
          <div className="merci-carte merci-compte">
            <p><strong>Ton espace client est prêt.</strong> Active-le pour suivre ta commande : un code te sera envoyé par e-mail, puis tu choisiras ton mot de passe.</p>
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
      {annule && detail.length > 0 && <p className="ess-erreur">Le paiement n&apos;a pas été effectué. Ton panier est toujours là : tu peux réessayer quand tu veux.</p>}
      {detail.length === 0 ? (
        <div className="vide">
          <p>Ton panier est vide.</p>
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

          <form className="formulaire commande" onSubmit={commander}>
            <h2>Tes coordonnées</h2>
            {paiementEnLigne
              ? <p className="note">Tu règles ensuite par carte sur la page de paiement sécurisée Stripe. Ta commande part en couture dès le paiement validé.</p>
              : <p className="note">Rien n&apos;est débité maintenant : tu m&apos;envoies ta demande, je te recontacte par e-mail (ou par téléphone si tu le souhaites) pour confirmer et convenir ensemble du paiement.</p>}
            <div className="champs-duo">
              <label>Prénom *<input autoComplete="given-name" value={client.prenom} onChange={maj("prenom")} placeholder="Camille" /></label>
              <label>Nom *<input autoComplete="family-name" value={client.nom} onChange={maj("nom")} placeholder="Martin" /></label>
            </div>
            <div className="champs-duo">
              <label>E-mail *<input type="email" autoComplete="email" value={client.email} onChange={maj("email")} placeholder="camille@exemple.fr" /></label>
              <label>Téléphone *<input type="tel" autoComplete="tel" value={client.telephone} onChange={maj("telephone")} placeholder="06 12 34 56 78" /></label>
            </div>
            <h3 className="formulaire-sous-titre">Adresse de livraison</h3>
            <label>Numéro et voie *<input autoComplete="address-line1" value={client.adresse_rue} onChange={maj("adresse_rue")} placeholder="12 rue des Lilas" /></label>
            <label>Complément (bâtiment, étage, digicode…)<input autoComplete="address-line2" value={client.adresse_complement} onChange={maj("adresse_complement")} placeholder="Bât. B, 3e étage" /></label>
            <div className="champs-duo champs-cp">
              <label>Code postal *<input inputMode="numeric" autoComplete="postal-code" maxLength={5} value={client.code_postal} onChange={maj("code_postal")} placeholder="75011" /></label>
              <label>Ville *<input autoComplete="address-level2" value={client.ville} onChange={maj("ville")} placeholder="Paris" /></label>
            </div>
            <label>Un mot pour l&apos;atelier (facultatif)<textarea rows={2} value={client.message} onChange={maj("message")} placeholder="C'est pour un cadeau de naissance…" /></label>
            {!connecte && <p className="note">Un espace client est créé avec ton e-mail pour suivre ta commande. <Link href="/compte" className="lien-souligne">Déjà un compte ? Se connecter</Link></p>}
            {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
            <button className="bouton bouton-plein" disabled={etat.envoi}>{etat.envoi
              ? (paiementEnLigne ? "Ouverture du paiement…" : "Envoi…")
              : paiementEnLigne ? `Payer ${prix(total)}` : `Envoyer ma demande de commande · ${prix(total)}`}</button>
          </form>
        </>
      )}
    </main>
  );
}
