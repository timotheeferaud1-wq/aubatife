import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const maxDuration = 60;

const AGES = {
  "6m": "a 6-month-old baby, sitting",
  "12m": "a 12-month-old toddler, standing",
  "2a": "a 2-year-old child, standing",
  "4a": "a 4-year-old child, standing",
};

const MODELE = process.env.GEMINI_IMAGE_MODEL || "gemini-3.1-flash-image";

async function enBase64(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Image de la pièce introuvable.");
  const buffer = Buffer.from(await res.arrayBuffer());
  return { mime_type: res.headers.get("content-type") || "image/jpeg", data: buffer.toString("base64") };
}

export async function POST(req) {
  const { haut_id, bas_id, age = "12m", regenerer = false } = await req.json();
  if (!haut_id || !bas_id || !AGES[age]) {
    return NextResponse.json({ erreur: "Choisis un haut, un bas et un âge." }, { status: 400 });
  }

  const db = supabaseAdmin();

  // 1. Cache : si cette combinaison a déjà été générée, on la renvoie gratuitement.
  if (!regenerer) {
    const { data: existant } = await db
      .from("essayages")
      .select("image_url")
      .match({ haut_id, bas_id, age })
      .maybeSingle();
    if (existant) return NextResponse.json({ image_url: existant.image_url, cache: true });
  }

  const { data: pieces, error } = await db.from("pieces").select("*").in("id", [haut_id, bas_id]);
  if (error || pieces.length !== 2) {
    return NextResponse.json({ erreur: "Pièces introuvables." }, { status: 404 });
  }
  const haut = pieces.find((p) => p.id === haut_id);
  const bas = pieces.find((p) => p.id === bas_id);

  // 2. Génération : les deux photos + une consigne précise.
  const [imgHaut, imgBas] = await Promise.all([enBase64(haut.image_url), enBase64(bas.image_url)]);
  const consigne =
    `Professional e-commerce photo of ${AGES[age]}, full body, centered, wearing EXACTLY ` +
    `the top shown in the first image and the bottom shown in the second image. ` +
    `Reproduce the garments faithfully: same colors, fabric, patterns, collar, buttons and cut. ` +
    `Plain warm light beige studio background, soft natural light, gentle smile, barefoot. ` +
    `No text, no logo, no other clothing items.`;

  const reponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODELE}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ parts: [{ text: consigne }, { inline_data: imgHaut }, { inline_data: imgBas }] }],
        generationConfig: { responseModalities: ["IMAGE"] },
      }),
    }
  );
  const json = await reponse.json();
  if (!reponse.ok) {
    return NextResponse.json({ erreur: json?.error?.message || "Erreur du générateur." }, { status: 502 });
  }
  const partie = json?.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
  const image = partie?.inlineData || partie?.inline_data;
  if (!image) {
    return NextResponse.json({ erreur: "Aucune image générée, réessaie." }, { status: 502 });
  }

  // 3. Sauvegarde dans Supabase pour ne plus jamais payer cette combinaison.
  const chemin = `${haut_id}_${bas_id}_${age}_${Date.now()}.png`;
  const { error: errUpload } = await db.storage
    .from("essayages")
    .upload(chemin, Buffer.from(image.data, "base64"), { contentType: image.mimeType || "image/png" });
  if (errUpload) return NextResponse.json({ erreur: errUpload.message }, { status: 500 });

  const image_url = db.storage.from("essayages").getPublicUrl(chemin).data.publicUrl;
  await db.from("essayages").upsert({ haut_id, bas_id, age, image_url }, { onConflict: "haut_id,bas_id,age" });

  return NextResponse.json({ image_url, cache: false });
}
