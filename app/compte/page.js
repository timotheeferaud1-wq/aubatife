import { Suspense } from "react";
import EspaceClient from "./EspaceClient";

export const metadata = { title: "Mon compte" };

export default function Compte() {
  return <Suspense fallback={<main className="page page-etroite" />}><EspaceClient /></Suspense>;
}
