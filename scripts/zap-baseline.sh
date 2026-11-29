#!/usr/bin/env bash
# ZAP baseline contra el frontend en marcha (fase 11).
#
#   bash scripts/zap-baseline.sh            # contra el gateway del compose (red kotaro_platformweb)
#
# Falla con cualquier alerta media o alta que no esté justificada en scripts/zap-rules.tsv.
set -euo pipefail
cd "$(dirname "$0")/.."
out="test-results/zap"
mkdir -p "$out"
cp scripts/zap-rules.tsv "$out/rules.tsv"
dir="$(cd "$out" && pwd -W 2>/dev/null || pwd)"
MSYS_NO_PATHCONV=1 docker run --rm --network "${ZAP_NETWORK:-kotaro_platformweb}" -v "$dir:/zap/wrk:rw" \
  zaproxy/zap-stable@sha256:9624669db72f54d86c4b46a7064518bd9bf79d8c61a4c31befa9923489f328af \
  zap-baseline.py -t "${ZAP_TARGET:-https://platform-gateway:9444/entrar}" -c rules.tsv -J zap.json -m 2 || true
node -e '
const r = require(process.argv[1]);
const bad = r.site.flatMap((s) => s.alerts).filter((a) => Number(a.riskcode) >= 2);
const ignored = new Set(require("fs").readFileSync(process.argv[2], "utf8").split("\n").filter((l) => /\tIGNORE\t/.test(l)).map((l) => l.split("\t")[0]));
const real = bad.filter((a) => !ignored.has(a.pluginid));
for (const a of r.site.flatMap((s) => s.alerts)) console.log(`${a.riskdesc.padEnd(24)} ${a.pluginid} ${a.name}${ignored.has(a.pluginid) ? "  (justificada)" : ""}`);
if (real.length) { console.error(`FALLO: ${real.length} alertas medias o altas sin justificar`); process.exit(1); }
console.log("ZAP: ninguna alerta media o alta sin justificar");
' "$PWD/$out/zap.json" "$PWD/scripts/zap-rules.tsv"
