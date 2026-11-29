// Forma de cada operación de la lista blanca (ver scripts/contract.mjs y ADR-004).

export type ParamKind = "uuid" | "integer";

/**
 * Cómo se releva la respuesta correcta: `json` se lee (y se puede inspeccionar),
 * `sse` y `stream` pasan sin leerse ni guardarse, `empty` no tiene cuerpo.
 */
export type ResponseKind = "json" | "empty" | "sse" | "stream";

export type OperationSpec = {
  readonly id: string;
  readonly method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Plantilla del contrato, por ejemplo /projects/{project_id}/runs/{number}. */
  readonly path: string;
  readonly params: readonly { readonly name: string; readonly kind: ParamKind }[];
  /** Parámetros de query declarados: los demás no se reenvían. */
  readonly query: readonly string[];
  readonly auth: boolean;
  readonly bodyTypes: readonly string[];
  readonly bodyRequired: boolean;
  readonly bodyLimit: number;
  readonly response: ResponseKind;
  /** Solo la usa el BFF (sesión): el navegador no puede llamarla directamente. */
  readonly bffOnly: boolean;
  /** Al terminar bien, la API corta todas las sesiones de la cuenta. */
  readonly endsSession: boolean;
  /** La respuesta es el User: el BFF actualiza el de la sesión. */
  readonly returnsUser: boolean;
};
