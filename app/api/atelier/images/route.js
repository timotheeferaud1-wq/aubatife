import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase-admin";

const ROLES = ["packshot", "porte", "detail", "ambiance"];

function autorise(req) {
  const code = process.env.ADMIN_CODE;
  if (!code) return "Ajoute la variable ADMIN_CODE dans Vercel pour activer l'atelier.";
  if (req.headers.get("x-code") !== code) return "Code atelier incorrect.";
  return null;
}

// Ajouter une photo à un produit
export async function POST(req) {
  const refus = autorise(req);
  if (refus) return NextResponse.json({ erreur: refus }, { status: 401 });

  const form = await req.formData();
  const slug = String(form.get("slug") || "");
  const role = String(form.get("role") || "");
  const fichier = form.get("image");
  if (!slug || !ROLES.includes(role) || !fichier || typeof fichier === "string") {
    return NextResponse.json({ erreur: "Produit, type de photo et image sont obligatoires." }, { status: 400 });
  }
  if (!fichier.type.startsWith("image/")) return NextResponse.json({ erreur: "Ce fichier n'est pas une image." }, { status: 400 });
  if (fichier.size > 10 * 1024 * 1024) return NextResponse.json({ erreur: "Image trop lourde (10 Mo max)." }, { status: 400 });

  const db = supabaseAdmin();
  const ext = (fichier.type.split("/")[1] || "jpg").replace("jpeg", "jpg");
  const chemin = `${slug}/${role}-${Date.now()}.${ext}`;
  const { error: errUpload } = await db.storage.from("produits").upload(chemin, fichier, { contentType: fichier.type });
  if (errUpload) return NextResponse.json({ erreur: errUpload.message }, { status: 500 });

  const url = db.storage.from("produits").getPublicUrl(chemin).data.publicUrl;
  const { count } = await db.from("produit_images").select("id", { count: "exact", head: true }).eq("produit_slug", slug).eq("role", role);
  const { data, error } = await db.from("produit_images").insert({ produit_slug: slug, role, url, ordre: (count || 0) + 1 }).select("id, role, url").single();
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });

  revalidatePath("/", "layout");
  return NextResponse.json(data);
}

// Retirer une photo
export async function DELETE(req) {
  const refus = autorise(req);
  if (refus) return NextResponse.json({ erreur: refus }, { status: 401 });
  const { id } = await req.json().catch(() => ({}));
  if (!id) return NextResponse.json({ erreur: "Photo manquante." }, { status: 400 });

  const { error } = await supabaseAdmin().from("produit_images").delete().eq("id", id);
  if (error) return NextResponse.json({ erreur: error.message }, { status: 500 });
  revalidatePath("/", "layout");
  return NextResponse.json({ ok: true });
}
