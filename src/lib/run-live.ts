"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { keys } from "./api/queries";
import type { Run } from "./api/types";

// Progreso en vivo de una ejecución (fase 7).
//
// - SSE por el BFF (/bff/projects/{id}/runs/{n}/events): `progress` trae el Run cuando
//   cambia, `end` el estado final, y `reconnect` pide abrir otro (cada conexión dura
//   como mucho 5 min). Cada evento actualiza la caché de getRun.
// - Si el stream falla (por ejemplo 429 too_many_streams: 2 por usuario), se pasa a
//   sondear getRun cada 2,5 s y se vuelve a intentar el SSE a los 30 s.
// - Se cierra al ocultar la pestaña y al salir de la pantalla, y se reabre al volver.

export type LiveMode = "connecting" | "live" | "polling" | "off";

const TERMINAL = new Set(["completed", "cancelled", "failed"]);
const POLL_MS = 2500;
const RETRY_SSE_MS = 30_000;

export function isTerminal(status: string | undefined): boolean {
  return status !== undefined && TERMINAL.has(status);
}

export function useRunLive(projectId: string, n: number, enabled: boolean): LiveMode {
  const qc = useQueryClient();
  const [mode, setMode] = useState<LiveMode>("connecting");

  useEffect(() => {
    if (!enabled) return;
    const key = keys.run(projectId, n);
    const url = `/bff/projects/${projectId}/runs/${n}/events`;
    let es: EventSource | undefined;
    let poll: ReturnType<typeof setInterval> | undefined;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let finished = false;

    const apply = (raw: string) => {
      let run: Partial<Run>;
      try {
        run = JSON.parse(raw) as Partial<Run>;
      } catch {
        return;
      }
      qc.setQueryData(key, (old: object | undefined) => ({ ...(old ?? {}), ...run }));
      if (isTerminal(run.status)) {
        finished = true;
        stopAll();
        setMode("off");
        // Al terminar cambian los hallazgos, el resumen del proyecto y la lista de ejecuciones.
        void qc.invalidateQueries({ queryKey: ["project", projectId] });
      }
    };

    const stopAll = () => {
      es?.close();
      es = undefined;
      if (poll) clearInterval(poll);
      if (retry) clearTimeout(retry);
      poll = retry = undefined;
    };

    const startPolling = () => {
      stopAll();
      setMode("polling");
      poll = setInterval(() => {
        void qc.invalidateQueries({ queryKey: key }).then(() => {
          const run = qc.getQueryData<Run>(key);
          if (isTerminal(run?.status)) {
            finished = true;
            stopAll();
            setMode("off");
            void qc.invalidateQueries({ queryKey: ["project", projectId] });
          }
        });
      }, POLL_MS);
      retry = setTimeout(open, RETRY_SSE_MS);
    };

    function open() {
      if (finished || document.hidden) return;
      stopAll();
      es = new EventSource(url, { withCredentials: true });
      es.onopen = () => setMode("live");
      es.addEventListener("progress", (e) => apply((e as MessageEvent<string>).data));
      es.addEventListener("end", (e) => apply((e as MessageEvent<string>).data));
      es.addEventListener("reconnect", () => open());
      // EventSource no deja ver el estado HTTP: ante cualquier error, sondeo.
      es.onerror = () => {
        if (!finished) startPolling();
      };
    }

    const onVisibility = () => {
      if (document.hidden) {
        stopAll();
      } else if (!finished) {
        open();
      }
    };

    open();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      stopAll();
    };
  }, [projectId, n, enabled, qc]);

  return enabled ? mode : "off";
}
