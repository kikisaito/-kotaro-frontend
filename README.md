# Kotaro · frontend

Interfaz web de [Kotaro](https://github.com/kikisaito/kotaro), la plataforma de auditoría y hardening de APIs: un
analista registra su API, prueba que es suya, la audita y se lleva los hallazgos, el reporte y el paquete de
protección.

> **Estado**: fase 0 hecha (esqueleto, CSP con nonce, CI e integración en el gateway). Siguiente: fase 1.

## Arrancar

Con el backend ([`kikisaito/kotaro`](https://github.com/kikisaito/kotaro)) clonado al lado, en `../kotaro`:

```bash
cd ../kotaro
docker compose --profile web up -d --build --wait platform-web
# https://localhost:9444/
```

Desarrollo y pruebas:

```bash
npm ci
npm run check            # lint, formato, tipos y pruebas
npm run build && bash scripts/smoke.sh
```

- **Decisiones**: [`docs/adr/`](docs/adr/).

- **Plan**: [`PLAN.md`](PLAN.md), con un documento por fase en [`docs/fases/`](docs/fases/).
- **Contrato de la API** (manda sobre todo lo demás):
  [`plataforma/app/openapi.yaml`](https://github.com/kikisaito/kotaro/blob/main/plataforma/app/openapi.yaml) del
  backend, y su guía [`docs/plataforma/frontend.md`](https://github.com/kikisaito/kotaro/blob/main/docs/plataforma/frontend.md).
- **Stack previsto**: Next.js (App Router) + TypeScript como pantallas y BFF, TanStack Query, cliente generado del
  contrato, Tailwind, Vitest, MSW y Playwright.

## Fases

| # | Fase |
|---|---|
| 0 | [Decisiones y esqueleto](docs/fases/fase-00-decisiones-y-esqueleto.md) |
| 1 | [Contrato y BFF](docs/fases/fase-01-contrato-y-bff.md) |
| 2 | [Sistema de diseño y estructura](docs/fases/fase-02-sistema-de-diseno.md) |
| 3 | [Cuentas](docs/fases/fase-03-cuentas.md) |
| 4 | [Proyectos y verificación](docs/fases/fase-04-proyectos-y-verificacion.md) |
| 5 | [Contrato y política](docs/fases/fase-05-contrato-y-politica.md) |
| 6 | [Identidades y recursos](docs/fases/fase-06-identidades-y-recursos.md) |
| 7 | [Ejecuciones y progreso en vivo](docs/fases/fase-07-ejecuciones.md) |
| 8 | [Hallazgos y matriz](docs/fases/fase-08-hallazgos-y-matriz.md) |
| 9 | [Reportes y paquete de protección](docs/fases/fase-09-reportes-y-proteccion.md) |
| 10 | [Administración](docs/fases/fase-10-administracion.md) |
| 11 | [Seguridad del frontend](docs/fases/fase-11-seguridad.md) |
| 12 | [Validación punta a punta, estrés y accesibilidad](docs/fases/fase-12-validacion-e2e.md) |
| 13 | [Entrega y operación](docs/fases/fase-13-entrega.md) |
