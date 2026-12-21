"use client";

import { useState } from "react";

// Adresse de livraison puis départ vers la page de paiement Stripe
export default function PayerSurMesure({ jeton, initial }) {
  const [f, setF] = useState(initial);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const maj = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function payer(e) {
    e.preventDefault();
    setEnvoi(true); setErreur("");
    try {
      const res = await fetch("/api/sur-mesure/payer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jeton, ...f }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.url) throw new Error(json.erreur || "Le paiement n'a pas pu s'ouvrir.");
      window.location.href = json.url;
    } catch (e2) { setErreur(e2.message); setEnvoi(false); }
  }

  return (
    <form className="formulaire merci-carte sur-mesure-formulaire" onSubmit={payer} noValidate>
      <h2>Adresse de livraison</h2>
      <div className="champs-duo">
        <label><span>Prénom <span className="obligatoire">*</span></span><input autoComplete="given-name" value={f.prenom} onChange={maj("prenom")} required /></label>
        <label><span>Nom <span className="obligatoire">*</span></span><input autoComplete="family-name" value={f.nom} onChange={maj("nom")} required /></label>
      </div>
      <label><span>Adresse <span className="obligatoire">*</span></span><input autoComplete="address-line1" value={f.adresse_rue} onChange={maj("adresse_rue")} required /></label>
      <label>Complément<input autoComplete="address-line2" value={f.adresse_complement} onChange={maj("adresse_complement")} placeholder="Bâtiment, étage, digicode" /></label>
      <div className="champs-duo champs-cp">
        <label><span>Code postal <span className="obligatoire">*</span></span><input inputMode="numeric" autoComplete="postal-code" maxLength={5} value={f.code_postal} onChange={maj("code_postal")} required /></label>
        <label><span>Ville <span className="obligatoire">*</span></span><input autoComplete="address-level2" value={f.ville} onChange={maj("ville")} required /></label>
      </div>
      <label>Téléphone<input type="tel" autoComplete="tel" value={f.telephone} onChange={maj("telephone")} /></label>
      {erreur && <p className="ess-erreur">{erreur}</p>}
      <button className="bouton bouton-plein" disabled={envoi}>{envoi ? "Ouverture du paiement…" : "Payer ma pièce"}</button>
      <p className="note">Paiement sécurisé par Stripe.</p>
    </form>
  );
}
