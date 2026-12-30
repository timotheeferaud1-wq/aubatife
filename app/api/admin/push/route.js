import { NextResponse } from "next/server";
import { refusAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { CANAUX_PUSH, clesPush, testerPush } from "@/lib/push";

export const dynamic = "force-dynamic";
const erreur = (m, status = 400) => NextResponse.json({ erreur: m }, { status });

// Clé publique, nécessaire au navigateur pour s'abonner
export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return erreur(refus, 401);
  try { return NextResponse.json({ cle: (await clesPush(supabaseAdmin())).publique }); }
  catch (e) { console.error("[push]", e.message); return erreur("Les notifications ne sont pas disponibles.", 500); }
}

// { action: "abonner", abonnement, canaux } · { action: "lire" | "tester" | "retirer", endpoint }
export async function POST(req) {
  const refus = refusAdmin(req);
  if (refus) return erreur(refus, 401);
  const c = await req.json().catch(() => ({}));
  const db = supabaseAdmin();
  const endpoint = String(c.abonnement?.endpoint || c.endpoint || "");
  if (!/^https:\/\//.test(endpoint) || endpoint.length > 2000) return erreur("Appareil inconnu.");

  if (c.action === "abonner") {
    const { p256dh, auth } = c.abonnement?.keys || {};
    if (!p256dh || !auth) return erreur("Abonnement incomplet.");
    const canaux = CANAUX_PUSH.filter((x) => (c.canaux || CANAUX_PUSH).includes(x));
    const { error } = await db.from("push_abonnements").upsert({
      endpoint, p256dh: String(p256dh), auth: String(auth), canaux, appareil: String(req.headers.get("user-agent") || "").slice(0, 200),
    });
    return error ? erreur("L'appareil n'a pas pu être enregistré.", 500) : NextResponse.json({ canaux });
  }
  if (c.action === "lire") {
    const { data } = await db.from("push_abonnements").select("canaux").eq("endpoint", endpoint).maybeSingle();
    return NextResponse.json({ canaux: data?.canaux || null });
  }
  if (c.action === "tester") {
    const r = await testerPush(db, endpoint);
    return r.envoyes ? NextResponse.json({ ok: true }) : erreur(`Envoi refusé (${r.erreurs.join(", ")}).`, 502);
  }
  if (c.action === "retirer") {
    await db.from("push_abonnements").delete().eq("endpoint", endpoint);
    return NextResponse.json({ ok: true });
  }
  return erreur("Action inconnue.");
}
