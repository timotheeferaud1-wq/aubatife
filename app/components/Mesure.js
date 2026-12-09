"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Compte les pages vues pour le tableau de bord de l'atelier (sans cookie, rien n'est gardé dans le navigateur).
// Les visites de l'atelier lui-même (code admin enregistré sur cet appareil) ne sont pas comptées.
export default function Mesure() {
  const chemin = usePathname();
  const premiere = useRef(true);
  useEffect(() => {
    if (!chemin || /^\/(admin|atelier|studio)/.test(chemin)) return;
    try { if (localStorage.getItem("aubatife-admin")) return; } catch {}
    const corps = JSON.stringify({ chemin, referent: premiere.current ? document.referrer : "", premiere: premiere.current });
    premiere.current = false;
    try {
      if (!navigator.sendBeacon?.("/api/visite", new Blob([corps], { type: "text/plain" }))) {
        fetch("/api/visite", { method: "POST", body: corps, keepalive: true }).catch(() => {});
      }
    } catch {}
  }, [chemin]);
  return null;
}
