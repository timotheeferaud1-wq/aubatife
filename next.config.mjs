/** @type {import('next').NextConfig} */
const config = {
  images: {
    // Photos servies en WebP/AVIF à la bonne taille pour chaque écran (au lieu des JPEG d'origine de ~300 Ko)
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "lnrmumgfnlgoemlsxaec.supabase.co" }],
    minimumCacheTTL: 2678400,
  },
};
export default config;
