import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin } from "@/lib/admin";
import { calculerTableau, motDeLAtelier } from "@/lib/tableau";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Chiffres du tableau de bord ; ?mot=1 ajoute « le mot de l'atelier » (IA), ?regenerer=1 le réécrit
export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return NextResponse.json({ erreur: refus }, { status: 401 });
  const params = new URL(req.url).searchParams;
  const db = supabaseAdmin();
  try {
    const tableau = await calculerTableau(db, params.get("granularite") === "semaine" ? "semaine" : "jour");
    if (params.get("mot")) {
      const mot = await motDeLAtelier(db, tableau, { regenerer: params.get("regenerer") === "1", jetonOidc: req.headers.get("x-vercel-oidc-token") });
      return NextResponse.json({ mot });
    }
    return NextResponse.json(tableau);
  } catch (e) {
    return NextResponse.json({ erreur: e.message || "Le tableau de bord n'a pas pu être calculé." }, { status: 500 });
  }
}
