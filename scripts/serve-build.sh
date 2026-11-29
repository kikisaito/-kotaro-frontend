#!/usr/bin/env bash
# Sirve el build de producción (standalone) para las pruebas de Playwright.
#   PORT=3999 bash scripts/serve-build.sh
set -euo pipefail
[[ -f .next/standalone/server.js ]] || { echo "falta .next/standalone: corre npm run build" >&2; exit 1; }
mkdir -p .next/standalone/.next
cp -r .next/static .next/standalone/.next/
[[ -d public ]] && cp -r public .next/standalone/
cd .next/standalone
export PORT="${PORT:-3999}" HOSTNAME="${HOSTNAME_BIND:-localhost}"
exec node server.js
