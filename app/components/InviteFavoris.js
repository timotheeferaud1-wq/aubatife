"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { synchroniserFavoris } from "@/lib/favoris";

// Au premier favori sans être connectée : petite invitation (une seule fois) à se connecter
// pour retrouver ses favoris partout. Synchronise aussi les favoris d'un compte connecté.
export default function InviteFavoris() {
  const [visible, setVisible] = useState(false);
  const chemin = usePathname();
  useEffect(() => { synchroniserFavoris(); }, []);
  useEffect(() => {
    const montrer = () => setVisible(true);
    window.addEventListener("favoris-invite", montrer);
    return () => window.removeEventListener("favoris-invite", montrer);
  }, []);
  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => setVisible(false), 12000);
    return () => clearTimeout(t);
  }, [visible]);
  if (!visible || chemin.startsWith("/compte")) return null;
  return (
    <div className="invite-favoris" role="status">
      <span className="invite-favoris-coeur" aria-hidden="true">♥</span>
      <div>
        <strong>Ajouté à tes favoris !</strong>
        <p>Connecte-toi pour les retrouver sur ton téléphone et ton ordinateur.</p>
        <div className="invite-favoris-actions">
          <Link href="/compte?retour=/favoris" className="bouton bouton-plein bouton-petit" onClick={() => setVisible(false)}>Me connecter</Link>
          <button type="button" className="lien-souligne bouton-texte" onClick={() => setVisible(false)}>Plus tard</button>
        </div>
      </div>
    </div>
  );
}
