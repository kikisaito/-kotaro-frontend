import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * Enlace de la app: sin precarga salvo que se pida. Todas las páginas se renderizan
 * por petición (CSP con nonce), así que cada precarga de Next es un render completo
 * en el servidor; con el recorrido del proyecto y la barra superior eran una decena
 * por pantalla, y el gateway respondía 429 al navegar deprisa (fase 12).
 */
export default function Link({ prefetch = false, ...rest }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...rest} />;
}
