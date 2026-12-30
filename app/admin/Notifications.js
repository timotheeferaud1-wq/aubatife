"use client";

import { useEffect, useState } from "react";

const CANAUX = [["ventes", "⚽ Ventes"], ["chaud", "🔥 Paniers, favoris, recrues"], ["attentes", "🟨 À répondre, point du matin"]];
const URL_API = "/api/admin/push";

function octets(b64) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

// Notifications push sur cet appareil (Mac : app installée depuis Safari, ou simple onglet)
export default function Notifications({ api }) {
  const [ouvert, setOuvert] = useState(false);
  const [possible, setPossible] = useState(null);
  const [cle, setCle] = useState("");
  const [abo, setAbo] = useState(null);
  const [canaux, setCanaux] = useState([]);
  const [etat, setEtat] = useState("");
  const [occupe, setOccupe] = useState(false);

  useEffect(() => {
    const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setPossible(ok);
    if (!ok) return;
    (async () => {
      try {
        const reg = await navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin" });
        const existant = await reg.pushManager.getSubscription();
        if (existant) {
          const r = await api(URL_API, { methode: "POST", corps: { action: "lire", endpoint: existant.endpoint } });
          if (r.canaux) { setAbo(existant); setCanaux(r.canaux); }
        }
        setCle((await api(URL_API)).cle);
      } catch (e) { setEtat(e.message); }
    })();
  }, [api]);

  const faire = (f) => async () => {
    setOccupe(true); setEtat("");
    try { await f(); } catch (e) { setEtat(e.message); }
    setOccupe(false);
  };
  const enregistrer = async (a, liste) => {
    const r = await api(URL_API, { methode: "POST", corps: { action: "abonner", abonnement: a.toJSON(), canaux: liste } });
    setAbo(a); setCanaux(r.canaux);
  };
  const activer = faire(async () => {
    // Safari exige que la demande suive directement le clic
    if ((await Notification.requestPermission()) !== "granted") {
      throw new Error("Notifications bloquées. Autorise-les dans Réglages Système › Notifications › Aubatifé (ou Safari), puis réessaie.");
    }
    const reg = await navigator.serviceWorker.getRegistration("/admin");
    if (!reg) throw new Error("Recharge la page, puis réessaie.");
    const ancien = await reg.pushManager.getSubscription();
    if (ancien) await ancien.unsubscribe();
    const a = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: octets(cle) });
    await enregistrer(a, CANAUX.map(([id]) => id));
    await api(URL_API, { methode: "POST", corps: { action: "tester", endpoint: a.endpoint } });
    setEtat("✓ Activées : une notification de test arrive.");
  });
  const basculer = (id) => faire(() => enregistrer(abo, canaux.includes(id) ? canaux.filter((x) => x !== id) : [...canaux, id]))();
  const tester = faire(async () => {
    await api(URL_API, { methode: "POST", corps: { action: "tester", endpoint: abo.endpoint } });
    setEtat("✓ Notification de test envoyée");
  });
  const couper = faire(async () => {
    await api(URL_API, { methode: "POST", corps: { action: "retirer", endpoint: abo.endpoint } });
    await abo.unsubscribe();
    setAbo(null); setEtat("Notifications coupées sur cet appareil");
  });

  return (
    <>
      <button onClick={() => setOuvert(!ouvert)} aria-expanded={ouvert}>{abo ? "Notifications ✓" : "Notifications"}</button>
      {ouvert && (
        <div className="bo-notifs" ref={(el) => el?.scrollIntoView({ block: "nearest" })}>
          {etat && <p role="status">{etat}</p>}
          {possible === false && <p>Ce navigateur ne gère pas les notifications. Sur Mac, ouvre l&apos;admin dans Safari, puis Fichier › Ajouter au Dock.</p>}
          {possible && !abo && <button className="bo-notifs-activer" disabled={!cle || occupe} onClick={activer}>Activer sur cet appareil</button>}
          {abo && (
            <>
              {CANAUX.map(([id, nom]) => (
                <label key={id}><input type="checkbox" checked={canaux.includes(id)} disabled={occupe} onChange={() => basculer(id)} />{nom}</label>
              ))}
              <button disabled={occupe} onClick={tester}>Envoyer un test</button>
              <button disabled={occupe} onClick={couper}>Couper sur cet appareil</button>
            </>
          )}
        </div>
      )}
    </>
  );
}
