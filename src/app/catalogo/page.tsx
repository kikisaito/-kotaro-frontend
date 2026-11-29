import { notFound } from "next/navigation";
import { Catalog } from "./catalog";

// Catálogo de componentes (fase 2): solo en desarrollo o con KOTARO_CATALOG=1 (las
// pruebas de accesibilidad del CI). En producción no existe.
export const metadata = { title: "Catálogo de componentes" };

export default function Page() {
  if (process.env.NODE_ENV === "production" && process.env.KOTARO_CATALOG !== "1") notFound();
  return <Catalog />;
}
