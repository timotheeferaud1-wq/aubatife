"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { lirePanier, ecrirePanier } from "@/lib/panier";
import { prix } from "@/lib/produits";

export default function PanierClient({ produits }) {
  const [lignes, setLignes] = useState(null);
  const [client, setClient] = useState({ nom: "", email: "", telephone: "", adresse: "", message: "" });
  const [etat, setEtat] = useState({ envoi: false, erreur: "", numero: null });
  useEffect(() => setLignes(lirePanier()), []);

  function changer(i, delta) {
    const suivantes = lignes
      .map((l, j) => (j === i ? { ...l, quantite: l.quantite + delta } : l))
      .filter((l) => l.quantite > 0);
    setLignes(suivantes);
    ecrirePanier(suivantes);
  }

  async function commander(e) {
    e.preventDefault();
    if (!client.nom.trim() || !/^\S+@\S+\.\S+$/.test(client.email) || !client.adresse.trim()) {
      return setEtat({ envoi: false, erreur: "Indique ton nom, ton e-mail et ton adresse de livraison.", numero: null });
    }
    setEtat({ envoi: true, erreur: "", numero: null });
    const res = await fetch("/api/commande", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...client, lignes }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setEtat({ envoi: false, erreur: json.erreur || "La demande n'a pas pu être envoyée. Réessaie, ou écris-moi à contact@ohbatife.fr.", numero: null });
    ecrirePanier([]);
    setLignes([]);
    setEtat({ envoi: false, erreur: "", numero: json.numero });
  }

  if (lignes === null) return <main className="page" />;

  if (etat.numero) {
    return (
      <main className="page page-etroite merci-demande">
        <span className="merci-etoile" aria-hidden="true">✶</span>
        <p className="merci-manuscrit">Merci !</p>
        <h1>Nous reviendrons vers vous concernant votre demande de commande.</h1>
        <div className="merci-carte">
          <p>
            Votre demande n° <strong>{etat.numero}</strong> est bien envoyée. Un récapitulatif vient de partir dans
            votre boîte mail (pensez à regarder les indésirables).
          </p>
          <p>Notre équipe vous répondra sous 48&nbsp;heures pour confirmer les détails et convenir ensemble du paiement.</p>
        </div>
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
            <p className="note">Rien n&apos;est débité maintenant : tu m&apos;envoies ta demande, je te recontacte par e-mail (ou par téléphone si tu le souhaites) pour confirmer et convenir ensemble du paiement.</p>
            <label>Nom et prénom<input value={client.nom} onChange={maj("nom")} placeholder="Camille Martin" /></label>
            <label>E-mail<input type="email" value={client.email} onChange={maj("email")} placeholder="camille@exemple.fr" /></label>
            <label>Téléphone (facultatif)<input value={client.telephone} onChange={maj("telephone")} placeholder="06 12 34 56 78" /></label>
            <label>Adresse de livraison<textarea rows={3} value={client.adresse} onChange={maj("adresse")} placeholder="12 rue des Lilas, 75011 Paris" /></label>
            <label>Un mot pour l&apos;atelier (facultatif)<textarea rows={2} value={client.message} onChange={maj("message")} placeholder="C'est pour un cadeau de naissance…" /></label>
            {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
            <button className="bouton bouton-plein" disabled={etat.envoi}>{etat.envoi ? "Envoi…" : `Envoyer ma demande de commande · ${prix(total)}`}</button>
          </form>
        </>
      )}
    </main>
  );
}
