"use client";

import { useState } from "react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [etat, setEtat] = useState("");

  async function envoyer(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setEtat("Entre une adresse e-mail valide.");
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nom: "Newsletter", email, sujet: "Inscription newsletter", message: "Inscription à la newsletter" }),
    });
    setEtat(res.ok ? "Merci, tu es bien inscrit·e." : "Oups, réessaie dans un instant.");
    if (res.ok) setEmail("");
  }

  return (
    <>
      <form className="newsletter-form" onSubmit={envoyer}>
        <input type="email" placeholder="prenom@exemple.fr" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" className="bouton">S&apos;inscrire</button>
      </form>
      {etat && <p className="message-etat">{etat}</p>}
    </>
  );
}
