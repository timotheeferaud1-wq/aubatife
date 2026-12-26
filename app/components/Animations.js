"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Fait apparaître en douceur les éléments marqués .anim quand ils entrent à l'écran.
export default function Animations() {
  const chemin = usePathname();

  useEffect(() => {
    // Sur téléphone, on défile vite au doigt : tout s'affiche directement, sans attendre l'animation.
    if (window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 760px)").matches) return;
    document.documentElement.classList.add("anim-actives");

    const observateur = new IntersectionObserver(
      (entrees) => entrees.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("visible"); observateur.unobserve(e.target); }
      }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    const observer = () => document.querySelectorAll(".anim:not(.visible)").forEach((el) => observateur.observe(el));
    observer();
    // Les grilles filtrées se re-rendent : on surveille les nouveaux éléments
    const mutations = new MutationObserver(observer);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => { observateur.disconnect(); mutations.disconnect(); };
  }, [chemin]);

  return null;
}
