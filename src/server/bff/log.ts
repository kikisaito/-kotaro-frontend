import "server-only";

// Log del BFF (fase 13): una línea JSON por petición, como el backend. Va a stdout,
// de ahí a Vector y a Loki (source="web"). Nunca cuerpos, cookies, tokens ni
// contraseñas: solo lo que hace falta para seguir una petición y para las alertas.
// De estas líneas sale también la cobertura de operaciones de la fase 12.

export type BffLog = {
  request_id: string;
  op: string;
  method: string;
  status: number;
  duration_ms: number;
  user?: string;
  ip?: string;
  code?: string;
};

/** IPv4 → /24, IPv6 → /48: lo mismo que la bitácora del backend. */
export function maskIp(ip: string | undefined): string | undefined {
  if (!ip) return undefined;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return ip.replace(/\.\d{1,3}$/, ".0/24");
  if (ip.includes(":")) return `${ip.split(":").slice(0, 3).join(":")}::/48`;
  return undefined;
}

let sink: (line: string) => void = (line) => process.stdout.write(`${line}\n`);

/** Solo para las pruebas. */
export function setLogSink(fn: (line: string) => void): void {
  sink = fn;
}

export function logRequest(entry: BffLog): void {
  if (process.env.KOTARO_BFF_LOG === "0") return;
  sink(JSON.stringify({ time: new Date().toISOString(), logger: "bff", ...entry, ip: maskIp(entry.ip) }));
}
