import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { fermerSession } from "@/lib/comptes";

export async function POST() {
  await fermerSession(supabaseAdmin());
  return NextResponse.json({ ok: true });
}
