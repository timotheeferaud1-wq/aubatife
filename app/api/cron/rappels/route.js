import { NextResponse } from "next/server";
import { pointDuMatin } from "@/lib/rappels";

export const dynamic = "force-dynamic";

// Lancé chaque matin par Vercel (vercel.json › crons) : le point du matin dans le canal des attentes,
// avec tout ce qui attend l'atelier. Rien n'est envoyé si tout est à jour.
export async function GET(req) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ erreur: "Non autorisé." }, { status: 401 });
  }
  const r = await pointDuMatin();
  return NextResponse.json(r, { status: r.erreur && !r.rappels ? 500 : 200 });
}

