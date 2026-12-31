"use client";

import { useState } from "react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [etat, setEtat] = useState("");

  async function envoyer(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setEtat("Entre une adresse e-mail valide.");
    setEtat("…");
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    const r = await res?.json().catch(() => ({}));
    setEtat(!res?.ok ? r?.erreur || "Oups, réessaie dans un instant." : r.deja ? "Tu es déjà inscrit·e, à très vite !" : "Merci, tu es bien inscrit·e ! Un petit mot de bienvenue t'attend dans ta boîte mail.");
    if (res?.ok) setEmail("");
  }

  return (
    <>
      <form className="newsletter-form" onSubmit={envoyer}>
        <input type="email" placeholder="prenom@exemple.fr" aria-label="Ton adresse e-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" className="bouton">S&apos;inscrire</button>
      </form>
      {etat && <p className="message-etat">{etat}</p>}
    </>
  );
}
