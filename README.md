# Kotaro · frontend

![Kotaro: auditoría y hardening de APIs](docs/kotaro-preview.png)

Interfaz web de [Kotaro](https://github.com/kikisaito/kotaro), la plataforma de auditoría y hardening de APIs: un
analista registra su API, prueba que es suya, la audita y se lleva los hallazgos, el reporte y el paquete de
protección. Un administrador ve métricas anónimas y la bitácora.

> **Estado**: v1.0.0, fases 0 a 13 hechas. Reporte final: [`docs/reporte.md`](docs/reporte.md).

## Arrancar

Con el backend ([`kikisaito/kotaro`](https://github.com/kikisaito/kotaro)) clonado al lado, en `../kotaro`:

```bash
cd ../kotaro
python scripts/gen-env.py              # la primera vez
bash nginx/gen-dev-cert.sh             # certificado de desarrollo
docker compose --profile web up -d --build --wait
# https://localhost:9444/
```

Modo laboratorio, con VAmPI y la API endurecida como blancos: ver [`docs/operacion.md`](docs/operacion.md).

## Desarrollar y probar

```bash
npm ci
npm run check                     # contrato, lint, formato, tipos y pruebas unitarias
npm run build && bash scripts/smoke.sh && bash scripts/scan-bundle.sh
npm run test:e2e                  # navegador: catálogo, accesibilidad, CSP (sin backend)
```

Contra el stack real (backend en modo laboratorio):

```bash
NODE_EXTRA_CA_CERTS=../kotaro/nginx/certs/localhost.pem KOTARO_WEB_URL=https://localhost:9444 npm run test:integration
KOTARO_WEB_URL=https://localhost:9444 npm run test:e2e:lab
docker compose -f ../kotaro/docker-compose.yml logs --no-log-prefix platform-web | node scripts/op-coverage.mjs
bash scripts/zap-baseline.sh
```

## Cómo está hecho

- **Next.js 16 + TypeScript** sirve las pantallas y el **BFF** (`/bff/*`): el navegador solo tiene una cookie opaca;
  los tokens de la API se quedan en el servidor, con el refresco serializado (ADR-002, ADR-003).
- **El contrato manda**: los tipos y la lista blanca del BFF se generan de
  [`openapi.yaml`](https://github.com/kikisaito/kotaro/blob/main/plataforma/app/openapi.yaml), fijado por sha256
  (ADR-001, ADR-004).
- **CSP estricta con nonce**, sin `unsafe-*`, en todas las páginas (ADR-005).
- **Accesible**: WCAG 2.2 AA comprobado con axe en cada pantalla de las pruebas de navegador.

| Documento | Qué |
|---|---|
| [`PLAN.md`](PLAN.md) y [`docs/fases/`](docs/fases/) | El plan y cada fase con su resultado |
| [`docs/adr/`](docs/adr/) | Decisiones de arquitectura |
| [`docs/amenazas.md`](docs/amenazas.md) | STRIDE del frontend y el BFF, cada control con su prueba |
| [`docs/operacion.md`](docs/operacion.md) | Despliegue, variables, log, alertas, incidentes |
| [`docs/guia-usuario.md`](docs/guia-usuario.md) | Guía para quien nunca auditó una API |
| [`docs/reporte.md`](docs/reporte.md) | Reporte final |
