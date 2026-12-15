"use client";

import { useEffect } from "react";
import { ecrirePanier } from "@/lib/panier";

// Le paiement est fait : le panier du navigateur est vidé.
export default function ViderPanier() {
  useEffect(() => ecrirePanier([]), []);
  return null;
}
