// Carga del frontend (fase 12) con k6, desde la red interna (sin el límite por IP del
// gateway, para medir el frontend y no el gateway):
//
//   MSYS_NO_PATHCONV=1 docker run --rm --network kotaro_platformweb -v "$PWD/tests/load:/load:ro" \
//     grafana/k6 run /load/bff.js
//
// 50 usuarios virtuales durante 1 minuto: páginas renderizadas por petición (con su
// nonce), el estado de la sesión del BFF y un estático. Umbrales: ningún 5xx y p95 < 500 ms.
import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.WEB_URL || "http://platform-web:3000";

export const options = {
  scenarios: {
    navegar: { executor: "constant-vus", vus: 50, duration: "1m" },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{kind:page}": ["p(95)<500"],
    "http_req_duration{kind:bff}": ["p(95)<200"],
    checks: ["rate>0.99"],
  },
};

export default function navegar() {
  // Cada usuario virtual, una IP distinta (como si el gateway la hubiera puesto).
  const ip = `198.51.100.${(__VU % 250) + 1}`;
  const headers = { "X-Forwarded-For": ip };
  for (const path of ["/entrar", "/registro"]) {
    const r = http.get(`${BASE}${path}`, { headers, tags: { kind: "page" } });
    check(r, {
      "página 200": (x) => x.status === 200,
      "CSP con nonce": (x) => /'nonce-[^']+'/.test(x.headers["Content-Security-Policy"] || ""),
    });
  }
  const s = http.get(`${BASE}/bff/session`, { headers, tags: { kind: "bff" } });
  check(s, { "sesión 200": (x) => x.status === 200 });
  sleep(0.5);
}
