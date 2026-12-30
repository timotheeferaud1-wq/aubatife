// Transforme un message Slack en notification courte (titre, texte, lien). Sans e-mail : une notification se lit écran verrouillé.
const nettoyer = (t) => String(t || "")
  .replace(/<([^|>]+)\|([^>]+)>/g, "$2")
  .replace(/\s*\([^()\s]+@[^()\s]+\)/g, "")
  .split("\n").filter((l) => !l.startsWith("👉")).map((l) => l.replace(/^>/, "")).join("\n")
  .replace(/\*/g, "").trim();

export function versNotification(canal, message) {
  let titre, corps, brut;
  if (typeof message === "string") {
    brut = message;
    const m = message.match(/^([\s\S]*?\*[^*]+\*)([\s\S]*)$/);
    titre = nettoyer(m ? m[1] : "Aubatifé").replace(/\s*:$/, "");
    corps = nettoyer(m ? m[2] : message);
  } else {
    titre = nettoyer(message.text);
    brut = (message.blocks || []).filter((b) => b.type === "section").map((b) => b.text.text).join("\n");
    corps = nettoyer(brut).split("\n").filter((l) => l.trim() !== titre).join("\n");
  }
  const produit = brut.match(/<https?:\/\/[^/|>]+(\/boutique\/[^|>]+)\|/);
  let url = "/admin";
  if (canal === "ventes") url = "/admin?section=commandes";
  else if (canal === "chaud") url = produit ? produit[1] : "/admin?section=clients";
  else if (typeof message !== "string") url = "/admin?section=accueil";
  else url = /Demande sur mesure/.test(brut) ? "/admin?section=sur-mesure" : "/admin?section=messages";
  return { titre: titre.slice(0, 120), corps: corps.slice(0, 400), url };
}
