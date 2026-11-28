"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Connexion() {
  const [mode, setMode] = useState("connexion");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [message, setMessage] = useState("");
  const [utilisateur, setUtilisateur] = useState(null);
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUtilisateur(data.user));
  }, []);

  async function valider(e) {
    e.preventDefault();
    setMessage("");
    if (!/^\S+@\S+\.\S+$/.test(email) || motDePasse.length < 6) {
      return setMessage("Entre un e-mail valide et un mot de passe de 6 caractères minimum.");
    }
    setEnvoi(true);
    const { data, error } = mode === "connexion"
      ? await supabase.auth.signInWithPassword({ email, password: motDePasse })
      : await supabase.auth.signUp({ email, password: motDePasse });
    setEnvoi(false);
    if (error) return setMessage(error.message === "Invalid login credentials" ? "E-mail ou mot de passe incorrect." : error.message);
    if (mode === "inscription" && !data.session) return setMessage("Compte créé ! Confirme ton adresse grâce à l'e-mail reçu.");
    setUtilisateur(data.user);
  }

  if (utilisateur) {
    return (
      <main className="page page-etroite">
        <h1>Mon compte</h1>
        <p className="sous-titre">Connecté·e avec {utilisateur.email}</p>
        <button className="bouton bouton-clair" onClick={async () => { await supabase.auth.signOut(); setUtilisateur(null); }}>
          Se déconnecter
        </button>
      </main>
    );
  }

  return (
    <main className="page page-etroite">
      <h1>{mode === "connexion" ? "Se connecter" : "Créer un compte"}</h1>
      <form className="formulaire" onSubmit={valider}>
        <label>E-mail<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="camille@exemple.fr" /></label>
        <label>Mot de passe<input type="password" value={motDePasse} onChange={(e) => setMotDePasse(e.target.value)} /></label>
        {message && <p className="message-etat">{message}</p>}
        <button className="bouton" disabled={envoi}>{envoi ? "…" : mode === "connexion" ? "Se connecter" : "Créer mon compte"}</button>
      </form>
      <button className="lien-souligne bouton-texte" onClick={() => { setMode(mode === "connexion" ? "inscription" : "connexion"); setMessage(""); }}>
        {mode === "connexion" ? "Pas encore de compte ? Créer un compte" : "Déjà un compte ? Se connecter"}
      </button>
    </main>
  );
}
