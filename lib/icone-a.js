// Icône « A » d'Aubatifé (onglet du navigateur, écran d'accueil du téléphone),
// dessinée dans la police du logo, Cormorant Garamond.
import { ImageResponse } from "next/og";

async function policeCormorant() {
  try {
    // Un ancien navigateur reçoit la police en TrueType, le format que lit ImageResponse.
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600&text=A", {
      headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_6_8) AppleWebKit/534.30 (KHTML, like Gecko) Version/5.0 Safari/534.30" },
    })).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function iconeA(taille) {
  const police = await policeCormorant();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#4a4637", color: "#f5f0e7", borderRadius: Math.round(taille * 0.22), fontFamily: "Cormorant", fontWeight: 600, fontSize: Math.round(taille * 0.78), paddingTop: Math.round(taille * 0.06) }}>
        A
      </div>
    ),
    { width: taille, height: taille, fonts: police ? [{ name: "Cormorant", data: police, weight: 600, style: "normal" }] : [] }
  );
}
