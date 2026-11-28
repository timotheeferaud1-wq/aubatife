"use client";

import { useState } from "react";

export default function FormulaireContact() {
  const [champs, setChamps] = useState({ nom: "", email: "", sujet: "Question", message: "" });
  const [etat, setEtat] = useState({ envoi: false, ok: false, erreur: "" });
  const maj = (cle) => (e) => setChamps({ ...champs, [cle]: e.target.value });

  async function envoyer(e) {
    e.preventDefault();
    if (!champs.nom.trim() || !/^\S+@\S+\.\S+$/.test(champs.email) || !champs.message.trim()) {
      return setEtat({ envoi: false, ok: false, erreur: "Remplis ton nom, une adresse e-mail valide et ton message." });
    }
    setEtat({ envoi: true, ok: false, erreur: "" });
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(champs),
    });
    if (res.ok) {
      setEtat({ envoi: false, ok: true, erreur: "" });
      setChamps({ nom: "", email: "", sujet: "Question", message: "" });
    } else {
      setEtat({ envoi: false, ok: false, erreur: "L'envoi n'a pas marché, réessaie dans un instant." });
    }
  }

  if (etat.ok) return <p className="message-etat">Merci, ton message est bien arrivé. Je te réponds très vite.</p>;

  return (
    <form className="formulaire" onSubmit={envoyer}>
      <label>Nom<input value={champs.nom} onChange={maj("nom")} placeholder="Camille Martin" /></label>
      <label>E-mail<input type="email" value={champs.email} onChange={maj("email")} placeholder="camille@exemple.fr" /></label>
      <label>Sujet
        <select value={champs.sujet} onChange={maj("sujet")}>
          <option>Question</option>
          <option>Commande</option>
          <option>Création sur mesure</option>
          <option>Autre</option>
        </select>
      </label>
      <label>Message<textarea rows={6} value={champs.message} onChange={maj("message")} placeholder="Bonjour, je voudrais savoir…" /></label>
      {etat.erreur && <p className="ess-erreur">{etat.erreur}</p>}
      <button className="bouton" disabled={etat.envoi}>{etat.envoi ? "Envoi…" : "Envoyer"}</button>
    </form>
  );
}
