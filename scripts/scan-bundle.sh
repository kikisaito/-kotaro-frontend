#!/usr/bin/env bash
# Fase 11: nada del servidor en lo que se sirve al navegador.
#
#   npm run build && bash scripts/scan-bundle.sh
#
# Busca en .next/static (todo lo público) nombres y valores que solo deben existir en
# el servidor: variables de entorno del BFF, la dirección interna de la API, código
# marcado server-only, y source maps. Falla si encuentra algo.
set -euo pipefail

dir=".next/static"
[[ -d "$dir" ]] || { echo "falta $dir: corre npm run build" >&2; exit 1; }

fail=0
check() {
  local what="$1" pattern="$2"
  if grep -rlE --include='*.js' --include='*.css' --include='*.json' "$pattern" "$dir" >/tmp/scan-hits 2>/dev/null; then
    echo "FALLO: $what en:"; sed 's/^/  /' /tmp/scan-hits; fail=1
  else
    echo "ok  sin $what"
  fi
}

check "SESSION_SECRET" "SESSION_SECRET"
check "KOTARO_API_URL" "KOTARO_API_URL"
check "la dirección interna de la API" "platform-api(:8000)?"
check "TRUST_PROXY" "TRUST_PROXY"
check "código del BFF (sesiones, tokens)" "refreshTokens|refresh_token|accessExpiresAt|withLock"
# Las Server Actions se comprueban en src/ (abajo): el runtime de Next siempre trae las
# constantes genéricas de su protocolo (NEXT_ACTION_*), aunque la app no use ninguna.
if find "$dir" -name '*.map' | grep -q .; then
  echo "FALLO: source maps públicos:"; find "$dir" -name '*.map' | sed 's/^/  /'; fail=1
else
  echo "ok  sin source maps"
fi
# Ningún «use server» en el código: el BFF va por route handlers (ADR-002).
if grep -rlE "^['\"]use server['\"]" src >/tmp/scan-hits 2>/dev/null; then
  echo "FALLO: Server Actions en:"; sed 's/^/  /' /tmp/scan-hits; fail=1
else
  echo "ok  sin Server Actions en src/"
fi
exit $fail
