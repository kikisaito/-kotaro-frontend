# Operación del frontend

Fase 13. Cómo se despliega, se configura, se observa y se responde a incidentes. El frontend no guarda datos: todo
vive en la API y su BD. Lo único con estado son las sesiones, en la memoria del proceso.

## Despliegue

Con el backend ([`kikisaito/kotaro`](https://github.com/kikisaito/kotaro)) clonado al lado, en `../kotaro`:

```bash
cd ../kotaro
python scripts/gen-env.py                                    # solo la primera vez (genera también PLATFORM_WEB_SESSION_SECRET)
bash nginx/gen-dev-cert.sh                                   # certificado de desarrollo
docker compose --profile web up -d --build --wait            # plataforma + frontend
# https://localhost:9444/
```

Modo laboratorio (solo desarrollo; VAmPI y la API endurecida como blancos):

```bash
docker compose -f vulnerable/docker-compose.yml up -d
docker compose -f docker-compose.yml -f docker-compose.lab.yml --profile web up -d --build --wait
```

La imagen (`kotaro-web`) corre sin root, con el sistema de archivos de solo lectura (`/tmp` en `tmpfs`), sin
capacidades, sin `npm`, con 512 MB y 256 procesos como máximo. Su `HEALTHCHECK` pide `/bff/health/ready`: sano si el
frontend responde y, a través del BFF, la API y su BD también. Redes: `platformweb` (con el gateway), `platformapi`
(con la API, sin la BD) y `siem` (solo para mandar su log). Ninguna sale a internet.

## Despliegue en Vercel (con la API en Railway)

Producción: **https://kotaro-ruddy.vercel.app** (proyecto `kotaro` de Vercel, rama `main`). La API está en
Railway (`deploy/railway/README.md` del backend). Las previews quedan protegidas por Vercel; producción es pública.

Diferencias con Docker:

| | Docker (una instancia) | Vercel (varias instancias) |
|---|---|---|
| Sesiones y candado del refresco | En memoria | Redis de Upstash (`KV_REST_API_URL`/`KV_REST_API_TOKEN`), cada sesión cifrada con AES-256-GCM; sin Redis el BFF no arranca |
| IP del usuario hacia la API | `X-Forwarded-For` | Cabecera firmada `X-Kotaro-Client-IP` con `KOTARO_API_CLIENT_IP_KEY` (la `BFF_CLIENT_IP_KEY` de la API) |
| Progreso en vivo (SSE) | Sin límite | `maxDuration` de 300 s por conexión; el navegador reconecta o sondea |
| Gateway Nginx | Delante | No hay: HSTS, CSP y demás cabeceras las pone el propio Next; los límites los aplica la API |

Variables de producción en Vercel: `KOTARO_API_URL`, `PUBLIC_ORIGIN=https://kotaro-ruddy.vercel.app`,
`SESSION_SECRET`, `KOTARO_API_CLIENT_IP_KEY`, `TRUST_PROXY=1` y las de Upstash (las pone la integración).
Comprobado en producción: las 4 pruebas de cuentas (`tests/e2e/lab/accounts.spec.ts`, con MFA y TOTP real)
pasan y la API registra la IP real del usuario.

## Variables

| Variable | Para qué | Por defecto |
|---|---|---|
| `KOTARO_API_URL` | La API por la red interna | `http://platform-api:8000` (compose) |
| `PUBLIC_ORIGIN` | Origen público; las peticiones que cambian algo deben venir de aquí (CSRF) | `https://localhost:9444` |
| `SESSION_SECRET` | Firma de la cookie de sesión (≥ 32 caracteres). **Obligatoria en producción** | `PLATFORM_WEB_SESSION_SECRET` del `.env` |
| `TRUST_PROXY` | `1`: confiar en el `X-Forwarded-For` del gateway (solo detrás de él) | `1` en el compose |
| `SESSION_IDLE_MINUTES` / `SESSION_ABSOLUTE_MINUTES` | Caducidad de la sesión | 30 / 720 |
| `KOTARO_SIEM_SYSLOG` | `host:puerto` de Vector para el log (syslog UDP, RFC 5424) | `vector:5141` |
| `KOTARO_BFF_LOG` | `0` apaga el log por petición | encendido |
| `KOTARO_CATALOG` | `1` publica `/catalogo` en producción (solo para las pruebas de accesibilidad) | apagado |

## Tareas

| Tarea | Cómo | Efecto |
|---|---|---|
| Rotar `SESSION_SECRET` | Cambiar `PLATFORM_WEB_SESSION_SECRET` y `docker compose --profile web up -d platform-web` | Todas las cookies dejan de valer: todos vuelven a entrar |
| Actualizar el contrato de la API | `npm run contract:sync ../kotaro/plataforma/app/openapi.yaml` → `npm run contract:gen` → `npm run check` | Los tipos y la lista blanca siguen al contrato nuevo; el CI falla si no se regeneraron |
| Reiniciar el frontend | `docker compose restart platform-web` | Se pierden las sesiones (están en memoria): los usuarios vuelven a entrar |
| Escalar a varias instancias | Cambiar `SessionStore` por uno compartido (PostgreSQL o Redis) **antes**: el candado del refresco es por proceso (ADR-003) | — |
| Ver el log | `docker compose logs platform-web` o Loki: `{source="web"}` | Una línea JSON por petición |

## Observabilidad

Cada petición al BFF deja una línea JSON (`src/server/bff/log.ts`) en stdout y, por syslog UDP, en Vector → Loki con la
etiqueta `source="web"`:

```json
{"time":"…","logger":"bff","request_id":"…","op":"getRun","method":"GET","status":200,"duration_ms":12,"user":"<uuid>","ip":"203.0.113.0/24"}
```

Nunca lleva cuerpos, cookies, tokens ni contraseñas (`tests/unit/log.test.ts`); la IP va enmascarada como en la
bitácora (/24 o /48). `op` es el `operationId` del contrato (o `login`, `logout`, `refreshTokens`, y `unknown` para
lo que no está en la lista blanca); `code` es el del error, si lo hay. El `request_id` es el del gateway, el mismo que
ve el usuario en un error y el que registra la API.

**Alertas** (`siem/rules/kotaro.yaml` del backend, grupo `kotaro-web`):

| Alerta | Cuándo | Severidad | Playbook |
|---|---|---|---|
| `CsrfRechazadoEnElFrontend` | ≥ 10 `csrf_failed` desde una IP en 5 min | alta | PB-2 |
| `SondeoDelBFF` | ≥ 20 rutas fuera del contrato desde una IP en 5 min | media | PB-2 |
| `SesionCortadaEnElFrontend` | La API rechaza un refresco (posible reuso de refresh token) | crítica | PB-1 |
| `ErroresDelFrontend` | ≥ 10 respuestas 5xx del BFF en 5 min | alta | PB-5 |

Probado: 25 rutas inventadas desde una IP disparan `SondeoDelBFF` en Alertmanager.

## Respuesta a incidentes del frontend

Anexo del plan de respuesta del backend (`docs/respuesta-incidentes.md`).

| Incidente | Qué hacer |
|---|---|
| **XSS reportado** | Reproducir en el laboratorio; la CSP debería haberlo bloqueado: revisar en la consola si hubo una violación. Corregir, añadir la carga a `tests/e2e/lab/security.spec.ts` y rotar `SESSION_SECRET` si pudo haber sesiones expuestas |
| **Dependencia comprometida** | `npm audit`, Dependabot; fijar la versión buena, `npm ci --ignore-scripts` (ningún paquete ejecuta código al instalarse), reconstruir la imagen y pasar Trivy |
| **Fuga de `SESSION_SECRET`** | Rotarlo (cierra todas las sesiones); revisar en Loki `{source="web"}` accesos con sesiones de antes de la rotación |
| **Alerta `SesionCortadaEnElFrontend`** | PB-1 del backend: la IP de la alerta suele ser la víctima; buscar al atacante en la bitácora |
| **El frontend no responde** | `docker compose ps platform-web` (su `HEALTHCHECK` incluye la API): si la API está caída, PB-5 |

## Respaldos

No hay nada que respaldar en el frontend: los datos están en la BD de la plataforma (respaldos 3-2-1 del backend) y
las sesiones son efímeras por diseño.
