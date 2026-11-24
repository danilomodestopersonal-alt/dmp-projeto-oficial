import DmpApp from "@/components/DmpApp";
import {Suspense} from "react";

export default function AppPage() {
  return <Suspense fallback={<main className="app-page" aria-busy="true">Carregando DMP...</main>}><DmpApp /></Suspense>;
}
