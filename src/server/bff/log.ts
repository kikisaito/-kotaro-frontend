import "server-only";
import { createSocket } from "node:dgram";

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

/**
 * Copia al SIEM (fase 13): con KOTARO_SIEM_SYSLOG=host:puerto, cada línea va también
 * por syslog UDP a Vector, con la etiqueta «web». UDP a propósito, como el gateway:
 * si el colector cae, el frontend no se frena.
 */
function siemSender(): ((line: string) => void) | undefined {
  const target = process.env.KOTARO_SIEM_SYSLOG;
  const m = target?.match(/^([A-Za-z0-9.-]{1,253}):(\d{1,5})$/);
  if (!m) return undefined;
  const [, host, port] = m;
  const socket = createSocket("udp4");
  socket.unref();
  socket.on("error", () => undefined);
  return (line) => {
    // RFC 5424 (134 = local0.info). Vector descarta un mensaje sin fecha: el formato
    // corto «<PRI>TAG: …» no llegaba a Loki.
    const msg = Buffer.from(`<134>1 ${new Date().toISOString()} platform-web web - - - ${line}`);
    socket.send(msg, Number(port), host, () => undefined);
  };
}

const toSiem = siemSender();

let sink: (line: string) => void = (line) => {
  process.stdout.write(`${line}\n`);
  toSiem?.(line);
};

/** Solo para las pruebas. */
export function setLogSink(fn: (line: string) => void): void {
  sink = fn;
}

export function logRequest(entry: BffLog): void {
  if (process.env.KOTARO_BFF_LOG === "0") return;
  sink(JSON.stringify({ time: new Date().toISOString(), logger: "bff", ...entry, ip: maskIp(entry.ip) }));
}
