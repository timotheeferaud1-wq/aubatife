// Point d'entrée Cloudflare : le site Next.js (OpenNext) + la tâche quotidienne qui remplace le cron de Vercel.
import site from "./.open-next/worker.js";

export default {
  fetch: site.fetch,

  // Tous les jours à 8 h UTC (voir "triggers" dans wrangler.jsonc) : relance des avis clients.
  async scheduled(controller, env, ctx) {
    const requete = new Request("https://www.aubatife.fr/api/cron/avis", {
      headers: { authorization: `Bearer ${env.CRON_SECRET}` },
    });
    ctx.waitUntil(
      site.fetch(requete, env, ctx).then(async (r) => {
        if (!r.ok) console.error("[cron] avis :", r.status, await r.text());
      })
    );
  },
};

// Objets exportés par OpenNext (file d'attente de revalidation, etc.)
export * from "./.open-next/worker.js";
