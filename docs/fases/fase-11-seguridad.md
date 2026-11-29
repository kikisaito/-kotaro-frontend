# Fase 11 · Seguridad del frontend

[← Fase 10](fase-10-administracion.md) · [Plan](../../PLAN.md) · Siguiente: [Fase 12 →](fase-12-validacion-e2e.md)

## Objetivo

Auditar el frontend y el BFF con el mismo rigor que el backend: modelo de amenazas, pruebas dirigidas, escáneres y
revisión de código. Las reglas de seguridad se aplicaron en cada fase; aquí se **comprueban** juntas y se cierran los
huecos.

## Depende de

Fases 1–10.

## Entregables

### Modelo de amenazas (`docs/amenazas.md`, STRIDE)

| Componente | Amenazas principales |
|---|---|
| Navegador | XSS por datos del usuario o de las APIs auditadas (títulos, evidencia, nombres, `found`, bitácora); *clickjacking*; fuga por `Referer`; extensiones |
| Cookie de sesión | Robo (XSS, red), fijación, CSRF, vida demasiado larga |
| BFF | Proxy abierto (SSRF hacia la red interna), *path traversal* en la lista blanca, inyección de cabeceras, confusión de sesiones entre usuarios, agotamiento (SSE, descargas grandes), fuga de tokens en logs o errores |
| Sesión en memoria | Volcado de memoria, reinicio (pérdida), carrera en el refresco |
| Dependencias | Paquete npm comprometido, *typosquatting* |
| Compilación | Secretos en el bundle (`NEXT_PUBLIC_*`), *source maps* públicos, claves que Next genera en el build y viajan en la imagen (cifrado de Server Actions, *preview mode*): fijar `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` fuera de la imagen o confirmar que no se usan |

Cada amenaza con su control, la fase que lo implementó y la prueba que lo demuestra.

### Controles a comprobar

- **CSP**: `default-src 'self'; script-src 'nonce-…' 'strict-dynamic'; style-src 'self'; img-src 'self' data:;
  connect-src 'self'; frame-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self';
  object-src 'none'`, sin `unsafe-*`. Más `Trusted Types` (`require-trusted-types-for 'script'`) si Next lo permite.
- **Cabeceras**: HSTS, `nosniff`, `Referrer-Policy: no-referrer`, COOP/COEP/CORP, `Permissions-Policy`,
  `Cache-Control: no-store` en todo lo autenticado.
- **Cookies**: solo `kotaro_sid` (y la del tema, no sensible); flags correctos; prefijo `__Host-`.
- **Sin secretos en el cliente**: búsqueda en `.next/static` de `SESSION_SECRET`, URLs internas
  (`platform-api`), tokens; sin *source maps* en producción.
- **Logs del BFF**: sin cuerpos, tokens, cookies ni contraseñas (prueba que busca patrones en los logs de una
  corrida e2e completa).
- **Lista blanca**: *fuzzing* de rutas del BFF (codificaciones, `//`, `..`, mayúsculas, `;`, métodos raros).

### Escáneres y revisión

| Herramienta | Contra qué | Umbral |
|---|---|---|
| ZAP (baseline + activo autenticado) | `https://localhost:9444/` con una sesión de prueba | 0 alertas medias o altas |
| Nuclei | El frontend | 0 hallazgos medios o altos |
| Semgrep (reglas de React, Next y TypeScript) | El código | 0 hallazgos sin justificar |
| `npm audit` / Dependabot / Trivy | Dependencias e imagen | 0 altas o críticas |
| Kotaro | ¡El propio BFF! Importar su contrato y auditarlo con la plataforma en modo laboratorio | Documentar el resultado |

### Pruebas dirigidas

- **Cargas XSS** (lista de cargas típicas) metidas en cada campo que la API devuelve (nombre de proyecto, descripción,
  nombre de identidad, título y evidencia de hallazgo, `found`, avisos del contrato, bitácora) → se ven como texto y
  no se ejecuta nada (Playwright escuchando `dialog` y errores de CSP).
- **CSRF**: formulario en otro origen que intenta crear un proyecto o borrar la cuenta → 403.
- **Clickjacking**: la app en un iframe de otro origen no carga.
- **Sesión**: robar la cookie y usarla desde otra IP sigue funcionando (limitación conocida, documentada) pero se
  invalida al cerrar sesión, cambiar contraseña o activar MFA.
- **Reuso**: dos BFF de prueba compartiendo un refresh → la API corta todo y el BFF lleva al login.

## ✅ Criterio de aceptación

- ZAP y Nuclei sin alertas medias o altas.
- Ninguna carga XSS se ejecuta en ninguna pantalla.
- STRIDE completo, con cada control enlazado a su prueba.
- CSP sin `unsafe-*` en todas las páginas.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Que Next necesite `unsafe-eval` en desarrollo | Solo en `next dev`; el CI comprueba la CSP del build de producción |
| Componentes de terceros que inyectan HTML | Revisión al añadir dependencias; Semgrep busca `dangerouslySetInnerHTML` también en `node_modules` usados |
