import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin, cleSecrete } from "@/lib/supabase-admin";
import { jourParis } from "@/lib/tableau";

// Mesure d'audience du site, sans cookie : une ligne par page vue. Le visiteur est une empreinte
// du jour (adresse IP + navigateur + date, hachées avec un secret) : impossible de le suivre d'un jour à l'autre.
const ROBOTS = /bot|crawl|spider|slurp|preview|fetch|curl|wget|python|headless|lighthouse|vercel|facebookexternalhit|whatsapp|monitor|scan/i;

function source(referent) {
  try {
    const hote = new URL(referent).hostname.replace(/^www\./, "");
    if (/aubatife|vercel\.app$/.test(hote)) return null; // navigation interne
    if (hote.includes("instagram")) return "instagram";
    if (hote.includes("facebook") || hote === "fb.com" || hote.startsWith("fb.")) return "facebook";
    if (hote.includes("google")) return "google";
    if (hote.includes("pinterest")) return "pinterest";
    if (hote.includes("tiktok")) return "tiktok";
    return hote.slice(0, 80);
  } catch {
    return "";
  }
}

export async function POST(req) {
  const ua = req.headers.get("user-agent") || "";
  if (!ua || ROBOTS.test(ua)) return NextResponse.json({ ok: true });
  const hote = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(":")[0];
  if (!/(^|\.)aubatife\.fr$/.test(hote)) return NextResponse.json({ ok: true }); // seulement aubatife.fr
  const corps = await req.json().catch(() => ({}));
  const chemin = String(corps.chemin || "").split("?")[0].slice(0, 200);
  if (!chemin.startsWith("/") || /^\/(admin|atelier|studio|api)\b/.test(chemin)) return NextResponse.json({ ok: true });

  const jour = jourParis();
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim();
  const visiteur = crypto.createHmac("sha256", process.env.SESSION_SECRET || cleSecrete() || "aubatife")
    .update(`${ip}|${ua}|${jour}`).digest("hex").slice(0, 24);
  const appareil = /iPad|Tablet/i.test(ua) ? "tablette" : /Mobi|Android|iPhone/i.test(ua) ? "mobile" : "ordinateur";
  let ville = null;
  try { ville = decodeURIComponent(req.headers.get("x-vercel-ip-city") || "") || null; } catch {}

  await supabaseAdmin().from("visites").insert({
    jour, chemin, visiteur, appareil, ville,
    pays: req.headers.get("x-vercel-ip-country") || null,
    // Source seulement pour la première page de la visite ("" = accès direct)
    referent: corps.premiere ? source(corps.referent || "") ?? null : null,
  });
  return NextResponse.json({ ok: true });
}
