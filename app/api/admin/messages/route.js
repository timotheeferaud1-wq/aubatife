import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { refusAdmin } from "@/lib/admin";

const non = (msg, status = 400) => NextResponse.json({ erreur: msg }, { status });

// Messages reçus par le formulaire de contact
export async function GET(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { data, error } = await supabaseAdmin()
    .from("messages").select("id, nom, email, sujet, message, traite, created_at")
    .order("created_at", { ascending: false });
  if (error) return non(error.message, 500);
  return NextResponse.json({ messages: data });
}

// Marquer un message comme traité (ou non)
export async function PATCH(req) {
  const refus = refusAdmin(req);
  if (refus) return non(refus, 401);
  const { id, traite } = await req.json().catch(() => ({}));
  if (!id) return non("Message manquant.");
  const { error } = await supabaseAdmin().from("messages").update({ traite: !!traite }).eq("id", id);
  if (error) return non(error.message, 500);
  return NextResponse.json({ ok: true });
}
