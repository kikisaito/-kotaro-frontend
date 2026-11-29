"use client";

import QRCode from "qrcode";
import { useMemo } from "react";

/**
 * QR dibujado en el navegador como SVG de React (un <rect> por módulo): sin
 * servicios externos ni HTML crudo, así que el secreto nunca sale del navegador.
 */
export function QrCode({ value, label, size = 224 }: { value: string; label: string; size?: number }) {
  const qr = useMemo(() => QRCode.create(value, { errorCorrectionLevel: "M" }), [value]);
  const n = qr.modules.size;
  const quiet = 4;
  const cells: [number, number][] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.modules.get(y, x)) cells.push([x, y]);
  return (
    // Fondo blanco y módulos negros en los dos temas: los lectores de QR lo necesitan.
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${n + quiet * 2} ${n + quiet * 2}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className="rounded-[var(--radius-control)]"
    >
      <rect width="100%" height="100%" fill="#ffffff" />
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x + quiet} y={y + quiet} width={1} height={1} fill="#000000" />
      ))}
    </svg>
  );
}
