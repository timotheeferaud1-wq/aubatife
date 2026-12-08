"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

export default function Tri({ valeur }) {
  const router = useRouter();
  const chemin = usePathname();
  const params = useSearchParams();

  function changer(e) {
    const q = new URLSearchParams(params.toString());
    if (e.target.value === "vedette") q.delete("tri");
    else q.set("tri", e.target.value);
    router.push(q.toString() ? `${chemin}?${q}` : chemin, { scroll: false });
  }

  return (
    <label className="tri">
      <span className="note">Trier</span>
      <select value={valeur} onChange={changer}>
        <option value="vedette">En vedette</option>
        <option value="nouveautes">Nouveautés</option>
        <option value="prix-asc">Prix croissant</option>
        <option value="prix-desc">Prix décroissant</option>
      </select>
    </label>
  );
}
