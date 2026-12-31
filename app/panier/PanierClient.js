"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { lirePanier, ecrirePanier } from "@/lib/panier";
import { prix } from "@/lib/produits";
import { FRAIS_PORT, offreNoelActive } from "@/lib/site";
import { indiceFoulardOffert } from "@/lib/offre";
import { Connexion } from "@/app/compte/EspaceClient";
import EnteteFenetre from "@/app/components/EnteteFenetre";

// Libellé court au-dessus du champ ; astérisque pour les champs obligatoires
function Champ({ libelle, requis, children }) {
  return <label className="champ"><span>{libelle}{requis && <span className="requis" aria-hidden="true">*</span>}</span>{children}</label>;
}

const VIDE = { prenom: "", nom: "", email: "", telephone: "", adresse_rue: "", adresse_complement: "", code_postal: "", ville: "", message: "" };

export default function PanierClient({ produits, paiementEnLigne = false }) {
  const [lignes, setLignes] = useState(null);
  const [client, setClient] = useState(VIDE);
  const [connecte, setConnecte] = useState(false);
  const [etat, setEtat] = useState({ envoi: false, erreur: "", numero: null, compte: null, email: "" });
  const [annule, setAnnule] = useState(false);
  // Fenêtre de validation : null (fermée), "choix" (se connecter ou continuer sans compte), "formulaire"
  const [etape, setEtape] = useState(null);
  const [avecMessage, setAvecMessage] = useState(false);
  const fermer = () => setEtape(null);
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
    const obligatoiresOk = client.prenom.trim() && client.nom.trim() && /^\S+@\S+\.\S+$/.test(client.email)
      && client.adresse_rue.trim() && /^\d{5}$/.test(client.code_postal.trim()) && client.ville.trim();
    if (!obligatoiresOk) return setEtat({ ...etat, erreur: "Complète les champs marqués d'un * (code postal à 5 chiffres)." });
    if (client.telephone.trim() && client.telephone.replace(/\D/g, "").length < 10) return setEtat({ ...etat, erreur: "Le téléphone doit contenir 10 chiffres." });
    setEtat({ ...etat, envoi: true, erreur: "" });
    const res = await fetch("/api/commande", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...client, lignes }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) return setEtat({ ...etat, envoi: false, erreur: json.erreur || "La commande n'a pas pu être envoyée. Réessaie, ou écris-moi à contact@aubatife.fr." });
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
        <h1>Je reviens vers toi au sujet de ta commande.</h1>
        <div className="merci-carte">
          <p>
            Ta commande n° <strong>{etat.numero}</strong> est bien envoyée. Un récapitulatif vient de partir dans
            ta boîte mail (pense à regarder les indésirables).
          </p>
          <p>Je te réponds sous 48&nbsp;heures pour confirmer les détails et convenir ensemble du paiement.</p>
        </div>
        {etat.compte && !etat.compte.active && !connecte && (
          <div className="merci-carte merci-compte">
            <p><strong>Ton espace client est prêt.</strong> Active-le pour suivre ta commande : un code t&apos;est envoyé par e-mail, puis tu choisis ton mot de passe.</p>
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
  const iOffert = indiceFoulardOffert(detail.map((l) => ({ categorie: l.p.categorie, prix: l.p.prix, quantite: l.quantite })));
  const aPayer = (l, i) => l.p.prix * (l.quantite - (i === iOffert ? 1 : 0));
  const sousTotal = detail.reduce((s, l, i) => s + aPayer(l, i), 0);
  const total = Math.round((sousTotal + FRAIS_PORT) * 100) / 100;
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
          {offreNoelActive() && (() => {
            const pieces = detail.reduce((n, l) => n + l.quantite, 0);
            return (
              <p className={`panier-offre ${pieces >= 2 ? "gagnee" : ""}`}>
                {pieces >= 2
                  ? iOffert >= 0
                    ? <>✶ <strong>Ton foulard est offert</strong> : il est déjà déduit du total.</>
                    : <>✶ <strong>Ton foulard est offert</strong> avec cette commande. <Link href="/boutique?famille=accessoires&type=foulards" className="lien-souligne">Choisis-le ici</Link>, il passera à 0 € dans ton panier.</>
                  : <>✶ Ajoute <strong>encore 1 pièce</strong> et je t&apos;offre un foulard (jusqu&apos;au 31 décembre). <Link href="/boutique" className="lien-souligne">Voir la boutique</Link></>}
              </p>
            );
          })()}
          <ul className="panier">
            {detail.map((l, i) => (
              <li key={`${l.slug}-${l.taille}`}>
                <div className="panier-image"><img src={l.p.detoure || l.p.images[0]} alt={l.p.nomComplet} /></div>
                <div className="panier-info">
                  <Link href={`/boutique/${l.slug}`}>{l.p.nomComplet}</Link>
                  <span className="note">{l.taille}</span>
                </div>
                <div className="quantite">
                  <button onClick={() => changer(i, -1)} aria-label="Retirer un">−</button>
                  <span>{l.quantite}</span>
                  <button onClick={() => changer(i, 1)} aria-label="Ajouter un">+</button>
                </div>
                <span>{i === iOffert
                  ? <><s>{prix(l.p.prix * l.quantite)}</s> <strong className="prix-offert">{l.quantite > 1 ? prix(aPayer(l, i)) : "Offert"}</strong></>
                  : prix(l.p.prix * l.quantite)}</span>
              </li>
            ))}
          </ul>
          <div className="panier-recap">
          <div className="panier-sous-total">
            <span>Sous-total</span>
            <span>{prix(sousTotal)}</span>
          </div>
          <div className="panier-sous-total">
            <span>Livraison en France</span>
            <span>{prix(FRAIS_PORT)}</span>
          </div>
          <div className="panier-total">
            <span>Total</span>
            <strong>{prix(total)}</strong>
          </div>
          <p className="panier-port">Livraison incluse dans le total</p>
          </div>

          <button className="bouton bouton-plein panier-valider" onClick={valider}>Valider ma commande · {prix(total)}</button>
          <ul className="panier-rassurance">
            <li>Cousu main à la commande : 1 à 2 semaines de fabrication, puis 2 à 4 jours de livraison</li>
            <li>Paiement sécurisé · Retour ou échange sous 14 jours</li>
          </ul>
          <Link href="/boutique" className="lien-souligne panier-continuer">← Continuer mes achats</Link>

          {etape && (
            <div className="commande-voile" onClick={(e) => { if (e.target === e.currentTarget) setEtape(null); }}>
              <div className="commande-fenetre" role="dialog" aria-modal="true" aria-labelledby={etape === "connexion" ? "fenetre-titre" : "commande-titre"}>

                {etape === "choix" && (
                  <>
                    <EnteteFenetre id="commande-titre" titre="Valider ma commande" onFermer={fermer} />
                    <div className="commande-choix">
                      <button type="button" className="choix-texte" onClick={seConnecter} autoFocus>Se connecter</button>
                      <button type="button" className="choix-texte" onClick={() => setEtape("formulaire")}>Continuer sans se connecter</button>
                    </div>
                  </>
                )}

                {etape === "connexion" && (
                  <Connexion enFenetre onConnecte={apresConnexion} onRetour={() => setEtape("choix")} onFermer={fermer} />
                )}

                {etape === "formulaire" && (
                  <form className="formulaire commande-formulaire" onSubmit={commander} noValidate>
                    <EnteteFenetre id="commande-titre" titre={connecte ? "Vérifie tes informations" : "Tes coordonnées"}
                      onRetour={connecte ? null : () => setEtape("choix")} onFermer={fermer} />
                    {connecte && <p className="commande-aide">Informations de ton compte : corrige si besoin.</p>}
                    <div className="champs-duo">
                      <Champ libelle="Prénom" requis><input autoComplete="given-name" value={client.prenom} onChange={maj("prenom")} autoFocus={!connecte} aria-required="true" /></Champ>
                      <Champ libelle="Nom" requis><input autoComplete="family-name" value={client.nom} onChange={maj("nom")} aria-required="true" /></Champ>
                    </div>
                    <div className="champs-duo champs-empiles">
                      <Champ libelle="E-mail" requis><input type="email" autoComplete="email" value={client.email} onChange={maj("email")} readOnly={connecte} aria-required="true" /></Champ>
                      <Champ libelle="Téléphone"><input type="tel" autoComplete="tel" value={client.telephone} onChange={maj("telephone")} /></Champ>
                    </div>
                    <p className="commande-section">Livraison</p>
                    <Champ libelle="Adresse" requis><input autoComplete="address-line1" value={client.adresse_rue} onChange={maj("adresse_rue")} aria-required="true" /></Champ>
                    <Champ libelle="Complément"><input autoComplete="address-line2" value={client.adresse_complement} onChange={maj("adresse_complement")} placeholder="Bâtiment, étage, digicode" /></Champ>
                    <div className="champs-duo champs-cp">
                      <Champ libelle="Code postal" requis><input inputMode="numeric" autoComplete="postal-code" maxLength={5} value={client.code_postal} onChange={maj("code_postal")} aria-required="true" /></Champ>
                      <Champ libelle="Ville" requis><input autoComplete="address-level2" value={client.ville} onChange={maj("ville")} aria-required="true" /></Champ>
                    </div>
                    {avecMessage || client.message
                      ? <Champ libelle="Message"><textarea rows={2} value={client.message} onChange={maj("message")} autoFocus={avecMessage && !client.message} /></Champ>
                      : <button type="button" className="commande-lien" onClick={() => setAvecMessage(true)}>+ Ajouter un message</button>}
                    {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
                    <button className="bouton bouton-plein" disabled={etat.envoi}>{etat.envoi
                      ? (paiementEnLigne ? "Ouverture du paiement…" : "Envoi…")
                      : paiementEnLigne ? `Payer ${prix(total)}` : `Envoyer ma commande · ${prix(total)}`}</button>
                    <p className="commande-pied">
                      <span>* obligatoire</span>
                      <span>{paiementEnLigne ? "Paiement sécurisé par Stripe" : "Rien n'est débité maintenant"}</span>
                    </p>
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
