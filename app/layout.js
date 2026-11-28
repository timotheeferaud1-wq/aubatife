import "./globals.css";

export const metadata = {
  title: "Aubatifé",
  description: "Aubatifé",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
