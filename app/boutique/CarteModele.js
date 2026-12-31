"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { fondPastille } from "@/lib/produits";
import BoutonFavori from "../components/BoutonFavori";

const euros = (n) => Number(n).toLocaleString("fr-FR", { style: "currency", currency: "EUR" });

// Une carte par modèle : les pastilles changent la photo et le lien, sans quitter la liste.
export default function CarteModele({ variantes, depart = 0, prioritaire = false }) {
  const [i, setI] = useState(depart);
  const [vues, setVues] = useState(() => new Set([depart])); // photos déjà demandées : les autres couleurs ne se chargent qu'au toucher
  const p = variantes[i];
  // Nom court sur la carte : la matière est déjà dans la fiche (« Le Pantalon baggy », « Le Bloomer »)
  const nomModele = p.nomComplet.replace(new RegExp(`\\s*${p.couleurLabel}$`, "i"), "").replace(/\s+(en\s+)?velours côtelé/i, "").replace(/\s+(à|en)$/i, "");
  return (
    <article className="carte carte-modele">
      <Link href={`/boutique/${p.slug}`} className={`carte-image ${p.detoure ? "detouree" : ""}`}>
        {variantes.map((v, k) => vues.has(k) && (
          <Image key={v.slug} src={v.detoure || v.images[0]} alt={v.nomComplet} className={k === i ? "" : "cachee"} width={800} height={1000}
            sizes="(max-width: 760px) 50vw, (max-width: 1200px) 33vw, 25vw" priority={prioritaire && k === depart} />
        ))}
        {variantes.some((v) => v.badge) && <span className="badge">Nouveau</span>}
      </Link>
      <BoutonFavori slug={p.slug} nom={p.nomComplet} />
      <Link href={`/boutique/${p.slug}`} className="carte-titre">{nomModele}</Link>
      <span className="carte-bas">
        <span className="carte-prix">{euros(p.prix)}</span>
        <span className="carte-couleur">{p.couleurLabel}</span>
      </span>
      {variantes.length > 1 && (
        <span className="pastilles pastilles-choix" role="radiogroup" aria-label={`${variantes.length} couleurs`}>
          {variantes.map((v, k) => (
            <button key={v.slug} type="button" role="radio" aria-checked={k === i} aria-label={v.couleurLabel} title={v.couleurLabel}
              className={k === i ? "actif" : ""} style={{ background: fondPastille(v.couleur, v.couleurHex) }} onClick={() => { setVues((x) => new Set(x).add(k)); setI(k); }} />
          ))}
        </span>
      )}
    </article>
  );
}
