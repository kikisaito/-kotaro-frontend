"use client";

import { bffFetch } from "./api/client";

// Descargas por el BFF (fase 9): el binario se pide con fetch (así los errores llegan
// como ApiError, con su code) y se guarda con un enlace temporal.

/** Nombre de archivo de Content-Disposition, saneado: sin rutas ni caracteres de control. */
export function filenameFrom(disposition: string | null, fallback: string): string {
  const m = disposition?.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i);
  let name = m?.[1] ?? fallback;
  try {
    name = decodeURIComponent(name);
  } catch {
    // se queda como venía
  }
  name = name
    .replace(/[\u0000-\u001f\\/:*?"<>|]+/g, "_")
    .replace(/\.{2,}/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._]+(?=.)/, (m) => (m.includes("_") ? "_" : ""))
    .slice(0, 120);
  // Un nombre hecho solo de puntos y guiones bajos no es un nombre.
  return /[^._]/.test(name) ? name : fallback;
}

export async function sha256Hex(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function saveBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function download(path: string, fallback: string, init?: RequestInit) {
  const res = await bffFetch(path, init);
  const blob = await res.blob();
  const name = filenameFrom(res.headers.get("content-disposition"), fallback);
  saveBlob(blob, name);
  return { blob, res, name };
}
