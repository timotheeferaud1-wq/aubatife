// Icône d'Aubatifé (onglet du navigateur, écran d'accueil du téléphone) :
// le sceau sans les prénoms, cercles, étoile et ABTF, dans la police du logo (Cormorant Garamond).
import { ImageResponse } from "next/og";

async function policeCormorant() {
  try {
    // Un ancien navigateur reçoit la police en TrueType, le format que lit ImageResponse.
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@700&text=ABTF", {
      headers: { "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_6_8) AppleWebKit/534.30 (KHTML, like Gecko) Version/5.0 Safari/534.30" },
    })).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

const ETOILE = "M150.0,99.0 L153.1,107.8 L162.4,108.0 L155.0,113.6 L157.6,122.5 L150.0,117.2 L142.4,122.5 L145.0,113.6 L137.6,108.0 L146.9,107.8Z";

export async function iconeA(taille) {
  const police = await policeCormorant();
  const creme = "#f5f0e7";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#4a4637", borderRadius: Math.round(taille * 0.22), position: "relative" }}>
        <svg width={taille} height={taille} viewBox="22 22 256 256" style={{ position: "absolute", left: 0, top: 0 }}>
          <circle cx="150" cy="150" r="124" fill="none" stroke={creme} strokeWidth="7" />
          <circle cx="150" cy="150" r="92" fill="none" stroke={creme} strokeWidth="4" />
          <path d={ETOILE} fill={creme} transform="translate(-75 -60) scale(1.5)" />
        </svg>
        <div style={{ display: "flex", color: creme, fontFamily: "Cormorant", fontWeight: 700, fontSize: Math.round(taille * 0.255), letterSpacing: Math.max(0.5, taille * 0.008), marginTop: Math.round(taille * 0.12) }}>ABTF</div>
      </div>
    ),
    { width: taille, height: taille, fonts: police ? [{ name: "Cormorant", data: police, weight: 700, style: "normal" }] : [] }
  );
}
