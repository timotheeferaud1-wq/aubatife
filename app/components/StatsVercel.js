"use client";

import { Analytics } from "@vercel/analytics/next";
import { horsStats } from "@/app/components/Mesure";

// Statistiques Vercel, sans l'admin ni les appareils exclus (famille, atelier).
export default function StatsVercel() {
  return (
    <Analytics
      beforeSend={(event) => {
        try {
          const url = new URL(event.url);
          if (horsStats(url.pathname) || url.searchParams.has("sans-stats")) return null;
        } catch {}
        return event;
      }}
    />
  );
}
