import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, newNonce } from "@/lib/security/headers";

// Proxy de Next (antes «middleware»): genera el nonce de la CSP de cada página.
export function proxy(request: NextRequest) {
  // La raíz redirige aquí, sin cuerpo (ZAP 10044: una redirección hecha por la página
  // llevaba el HTML entero). Con cookie de sesión, a los proyectos; su layout vuelve a
  // comprobar la sesión y, si no vale, manda al login.
  if (request.nextUrl.pathname === "/") {
    const to = request.cookies.has("__Host-kotaro_sid") ? "/proyectos" : "/entrar";
    return NextResponse.redirect(new URL(to, request.url), 307);
  }
  const nonce = newNonce();
  const csp = buildCsp({ nonce, dev: process.env.NODE_ENV === "development" });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  // La ruta pedida, para que las guardas de los layouts sepan a dónde volver tras entrar.
  requestHeaders.set("x-kotaro-path", request.nextUrl.pathname + request.nextUrl.search);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  // Las páginas pueden mostrar datos de la cuenta: nada en cachés compartidas.
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export const config = {
  matcher: [
    {
      // /bff/ no son páginas: sus respuestas llevan su propia CSP (src/server/bff/forward.ts).
      source: "/((?!_next/static|_next/image|favicon.ico|bff/).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
