"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const CLE_EXCLU = "aubatife-sans-stats";

// Vrai si cette page ou cet appareil ne doit pas compter dans les statistiques :
// autre adresse qu'aubatife.fr, pages de l'admin, appareil de l'atelier (code admin enregistré) ou appareil exclu par le lien ?sans-stats.
export function horsStats(chemin) {
  if (/^\/(admin|atelier|studio)/.test(chemin || "")) return true;
  // Seul le vrai site compte : pas les adresses de test …vercel.app, ni localhost
  if (typeof window !== "undefined" && !/(^|\.)aubatife\.fr$/.test(window.location.hostname)) return true;
  try { return Boolean(localStorage.getItem("aubatife-admin") || localStorage.getItem(CLE_EXCLU)); } catch { return false; }
}

// Compte les pages vues pour le tableau de bord de l'atelier (sans cookie).
// Lien aubatife.fr/?sans-stats : cet appareil n'est plus compté (famille). ?avec-stats : il l'est à nouveau.
export default function Mesure() {
  const chemin = usePathname();
  const premiere = useRef(true);
  const [annonce, setAnnonce] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("sans-stats") || params.has("avec-stats")) {
      try {
        if (params.has("sans-stats")) { localStorage.setItem(CLE_EXCLU, "1"); setAnnonce("Cet appareil n'est plus compté dans les statistiques."); }
        else { localStorage.removeItem(CLE_EXCLU); setAnnonce("Cet appareil est de nouveau compté dans les statistiques."); }
      } catch {}
      params.delete("sans-stats"); params.delete("avec-stats");
      const reste = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (reste ? `?${reste}` : "") + window.location.hash);
      setTimeout(() => setAnnonce(""), 4000);
    }
  }, []);

  useEffect(() => {
    if (!chemin || horsStats(chemin)) return;
    const corps = JSON.stringify({ chemin, referent: premiere.current ? document.referrer : "", premiere: premiere.current });
    premiere.current = false;
    try {
      if (!navigator.sendBeacon?.("/api/visite", new Blob([corps], { type: "text/plain" }))) {
        fetch("/api/visite", { method: "POST", body: corps, keepalive: true }).catch(() => {});
      }
    } catch {}
  }, [chemin]);

  return annonce ? <div className="annonce-stats" role="status">{annonce}</div> : null;
}
