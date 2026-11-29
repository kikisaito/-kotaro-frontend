# Guía de Kotaro

Para quien nunca ha auditado una API. Kotaro prueba la seguridad de **tu** API: si una cuenta puede ver lo de otra,
si hay operaciones de administración abiertas a cualquiera, si faltan protecciones básicas. Te dice qué encontró, cómo
corregirlo y te da un gateway listo para desplegar delante de tu API.

## 1. Crea tu cuenta

Entra en Kotaro y crea una cuenta con una contraseña larga (una frase sirve). Acepta los términos de uso responsable:
Kotaro solo se usa sobre APIs tuyas o que tienes permiso para probar.

Recomendado: en **Mi cuenta**, activa el segundo factor (MFA) con una app de autenticación.

## 2. Registra tu API

En **Proyectos → Nuevo proyecto**, ponle un nombre y escribe la URL base de tu API (por ejemplo
`https://api.tuempresa.com/v1`). Tiene que ser pública: Kotaro no audita redes internas.

## 3. Demuestra que es tuya

En **Verificar**, elige una de dos:

- **Archivo**: publica un archivo de texto en la URL exacta que te indica, con el contenido exacto.
- **DNS**: crea un registro TXT en tu dominio.

Pulsa «Comprobar». Si falla, la pantalla te dice qué encontró y qué revisar. Kotaro lo vuelve a comprobar antes de
cada auditoría.

## 4. Sube el contrato de tu API

En **Contrato**, sube tu OpenAPI 3.0 o 3.1 (YAML o JSON), pégalo o da su URL. De ahí salen las operaciones que Kotaro
probará. Si cambias tu API, sube una versión nueva: Kotaro te muestra qué cambió.

## 5. Di quién puede hacer qué

En **Política**, cada operación necesita su regla: pública, con sesión, solo el dueño del recurso, el dueño o
administración, o solo administración. Kotaro sugiere una a partir del contrato, **pero revísala**: muchos contratos
declaran mal su seguridad, y esa es justamente una de las fallas que buscamos.

Para las reglas de «dueño», indica el campo que dice de quién es un recurso (por ejemplo `username` u `owner`).

## 6. Da cuentas de prueba

En **Identidades**, añade al menos dos cuentas de prueba de tu API (nunca de personas reales) y, si puedes, una de
administración. Puede ser con usuario y contraseña (Kotaro entra solo), con un token o con una cookie. Pulsa
«Probar» para confirmar que funcionan.

En cada identidad, añade sus **recursos**: objetos suyos, como el id de un pedido. Así Kotaro prueba si otra cuenta
puede verlos.

## 7. Audita

En **Ejecutar**, elige los módulos y lanza la ejecución. Los marcados como de riesgo pueden escribir en tu API o
mandarle ráfagas: úsalos sobre un entorno de pruebas. Sigue el progreso en vivo.

## 8. Lee los hallazgos

En **Hallazgos** ves lo encontrado, de lo más grave a lo menos, agrupado por tipo. Cada uno dice **qué hacer** y si el
paquete de protección lo cubre. Si un hallazgo no aplica, márcalo como falso positivo o riesgo aceptado, con una
justificación.

«Resuelto» significa que Kotaro **lo volvió a probar y ya no aparece**, no solo que no salió.

## 9. Protégete

Desde el **reporte** de una ejecución completada puedes imprimirlo, bajarlo en Excel o generar el **paquete de
protección**: un gateway con las mitigaciones de tus hallazgos y un sistema de alertas, listo para `docker compose
up`. Después, apunta el proyecto al gateway, verifícalo y repite la ejecución: lo que cubre el gateway quedará resuelto.
Lo que se corrige en el código, sigue abierto hasta que lo corrijas.
