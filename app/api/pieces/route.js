import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export async function GET() {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("pieces")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function PATCH(req) {
  const { id, reglage } = await req.json();
  const borne = (v, min, max, def) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : def);
  if (!id || !reglage) return NextResponse.json({ erreur: "Réglage incomplet." }, { status: 400 });

  const propre = {
    echelle: borne(reglage.echelle, 0.5, 1.6, 1),
    x: borne(reglage.x, -40, 40, 0),
    y: borne(reglage.y, -40, 40, 0),
  };
  const { data, error } = await supabaseAdmin()
    .from("pieces")
    .update({ reglage: propre })
    .eq("id", id)
    .select()
    .single();
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });
  return NextResponse.json(data);
}

export async function POST(req) {
  const form = await req.formData();
  const nom = String(form.get("nom") || "").trim();
  const type = form.get("type");
  const fichier = form.get("image");

  if (!nom || !["haut", "bas"].includes(type) || !fichier || typeof fichier === "string") {
    return NextResponse.json({ erreur: "Nom, type et image sont obligatoires." }, { status: 400 });
  }
  if (fichier.size > 8 * 1024 * 1024) {
    return NextResponse.json({ erreur: "Image trop lourde (8 Mo max)." }, { status: 400 });
  }

  const db = supabaseAdmin();
  const ext = (fichier.name.split(".").pop() || "jpg").toLowerCase();
  const chemin = `${type}/${crypto.randomUUID()}.${ext}`;

  const { error: errUpload } = await db.storage
    .from("pieces")
    .upload(chemin, fichier, { contentType: fichier.type });
  if (errUpload) return NextResponse.json({ erreur: errUpload.message }, { status: 500 });

  const image_url = db.storage.from("pieces").getPublicUrl(chemin).data.publicUrl;
  const { data, error } = await db
    .from("pieces")
    .insert({ nom, type, image_url })
    .select()
    .single();
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });
  return NextResponse.json(data);
}
