#!/usr/bin/env bash
# Prueba de humo del build de producción (fase 0).
#
#   bash scripts/smoke.sh               # arranca .next/standalone en :3999 y lo prueba
#   BASE_URL=https://localhost:9444 bash scripts/smoke.sh --no-start   # contra uno en marcha
#
# Comprueba: 200 en /, CSP con nonce y sin unsafe-*, cada <script> con el nonce de
# su petición, nonce distinto en cada petición, cabeceras de seguridad, sin
# X-Powered-By, 404 en una ruta inexistente y que la página no rompe sin API.
set -euo pipefail

start=1
[[ "${1:-}" == "--no-start" ]] && start=0
BASE_URL="${BASE_URL:-http://127.0.0.1:3999}"
CURL=(curl -sk --max-time 10)
tmp="$(mktemp -d)"
pid=""
cleanup() {
  [[ -n "$pid" ]] && kill "$pid" 2>/dev/null || true
  rm -rf "$tmp"
}
trap cleanup EXIT

fail() { echo "FALLO: $*" >&2; exit 1; }
ok() { echo "ok  $*"; }

if [[ $start == 1 ]]; then
  [[ -f .next/standalone/server.js ]] || fail "falta .next/standalone: corre npm run build"
  mkdir -p .next/standalone/.next
  cp -r .next/static .next/standalone/.next/
  [[ -d public ]] && cp -r public .next/standalone/
  # Sin API a propósito: la página debe decirlo, no romperse.
  # exec: el subshell se convierte en node, así $! es el pid del servidor y la limpieza lo mata.
  # En producción el BFF no arranca sin SESSION_SECRET (ADR-003): uno aleatorio de usar y tirar.
  secret="$(openssl rand -base64 36)"
  (cd .next/standalone && PORT=3999 HOSTNAME=127.0.0.1 KOTARO_API_URL=http://127.0.0.1:1 \
    SESSION_SECRET="$secret" exec node server.js >"$tmp/server.log" 2>&1) &
  pid=$!
  for _ in $(seq 1 40); do "${CURL[@]}" -o /dev/null "$BASE_URL/" && break; sleep 0.5; done
fi

fetch() { "${CURL[@]}" -D "$tmp/$1.h" -o "$tmp/$1.html" -w '%{http_code}' "$BASE_URL${2:-/}"; }

[[ "$(fetch a /entrar)" == 200 ]] || fail "GET /entrar no respondió 200"
ok "GET /entrar → 200"

h="$(tr -d '\r' <"$tmp/a.h")"
csp="$(grep -i '^content-security-policy:' <<<"$h" | head -1 | cut -d' ' -f2-)"
[[ -n "$csp" ]] || fail "sin Content-Security-Policy"
[[ "$(grep -ci '^content-security-policy:' <<<"$h")" == 1 ]] || fail "más de una CSP (¿el gateway añade otra?)"
grep -q "unsafe-" <<<"$csp" && fail "la CSP tiene unsafe-*: $csp"
nonce="$(grep -oE "'nonce-[^']+'" <<<"$csp" | head -1 | sed -E "s/'nonce-(.*)'/\1/")"
[[ -n "$nonce" ]] || fail "la CSP no tiene nonce"
ok "CSP con nonce y sin unsafe-*"

scripts="$(grep -oE '<script[^>]*>' "$tmp/a.html" || true)"
[[ -n "$scripts" ]] || fail "la página no tiene scripts (¿build roto?)"
bad="$(grep -v "nonce=\"$nonce\"" <<<"$scripts" || true)"
[[ -z "$bad" ]] || fail "scripts sin el nonce de la petición: $bad"
ok "todos los <script> ($(wc -l <<<"$scripts")) llevan el nonce"

fetch b /entrar >/dev/null
nonce2="$(tr -d '\r' <"$tmp/b.h" | grep -i '^content-security-policy:' | grep -oE "'nonce-[^']+'" | head -1)"
[[ "$nonce2" != "'nonce-$nonce'" ]] || fail "el nonce se repite entre peticiones"
ok "nonce distinto en cada petición"

for hdr in x-content-type-options x-frame-options referrer-policy cross-origin-opener-policy permissions-policy; do
  grep -qi "^$hdr:" <<<"$h" || fail "falta la cabecera $hdr"
done
grep -qi '^x-powered-by:' <<<"$h" && fail "X-Powered-By presente"
grep -qi '^cache-control: no-store' <<<"$h" || fail "la página no lleva Cache-Control: no-store"
ok "cabeceras de seguridad, sin X-Powered-By"

[[ "$(fetch c /ruta-que-no-existe)" == 404 ]] || fail "una ruta inexistente no da 404"
ok "ruta inexistente → 404"

if [[ $start == 1 ]]; then
  fetch t /terminos >/dev/null
  grep -q 'role="alert"' "$tmp/t.html" || fail "sin API, /terminos no muestra el aviso"
  [[ "$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/")" == 307 ]] || fail "/ sin sesión no redirige"
  ok "sin API, la página avisa en vez de romperse"
fi

echo "prueba de humo: todo bien"
