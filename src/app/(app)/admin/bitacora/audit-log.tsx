"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { Empty, ErrorState, Loading } from "@/components/ui/states";
import { Table, Td, THead, Th } from "@/components/ui/table";
import { api } from "@/lib/api/client";
import { formatDateTime } from "@/lib/format";

// Bitácora de seguridad (fase 10): de la más reciente a la más antigua, paginada por
// cursor (before_id = next_before_id). La IP llega enmascarada (/24) y los detalles
// son datos: se muestran como texto.

const UUID = /^[0-9a-fA-F-]{36}$/;
const EVENT = /^[a-z0-9_.:-]{1,64}$/;

function detailText(d: unknown): string {
  try {
    const s = JSON.stringify(d);
    return s === "{}" ? "" : s;
  } catch {
    return "";
  }
}

export function AuditLogScreen() {
  const [eventType, setEventType] = useState("");
  const [userId, setUserId] = useState("");
  const [since, setSince] = useState("");
  const [applied, setApplied] = useState({ eventType: "", userId: "", since: "" });
  const bad = {
    eventType: eventType && !EVENT.test(eventType) ? "Minúsculas, números, _ . : -" : undefined,
    userId: userId && !UUID.test(userId) ? "Un id de usuario (UUID)." : undefined,
  };

  const q = useInfiniteQuery({
    queryKey: ["admin", "audit", applied],
    initialPageParam: undefined as number | undefined,
    queryFn: async ({ pageParam }) =>
      (
        await api.GET("/admin/audit-log", {
          params: {
            query: {
              limit: 50,
              ...(pageParam ? { before_id: pageParam } : {}),
              ...(applied.eventType ? { event_type: applied.eventType } : {}),
              ...(applied.userId ? { user_id: applied.userId } : {}),
              ...(applied.since ? { since: new Date(applied.since).toISOString() } : {}),
            },
          },
        })
      ).data!,
    getNextPageParam: (last) => last.next_before_id ?? undefined,
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">Bitácora</h1>
        <p className="text-ink-soft max-w-prose">
          Los eventos de seguridad de la plataforma, de lo más reciente a lo más antiguo. Inmutable.
        </p>
      </div>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!bad.eventType && !bad.userId) setApplied({ eventType, userId, since });
        }}
      >
        <TextField
          label="Tipo de evento"
          placeholder="login_failed"
          className="font-mono"
          value={eventType}
          onChange={(e) => setEventType(e.target.value)}
          error={bad.eventType}
        />
        <TextField
          label="Usuario (id)"
          className="font-mono"
          value={userId}
          onChange={(e) => setUserId(e.target.value)}
          error={bad.userId}
        />
        <TextField
          label="Desde"
          type="datetime-local"
          value={since}
          onChange={(e) => setSince(e.target.value)}
        />
        <Button type="submit">Filtrar</Button>
      </form>

      {q.isPending ? (
        <Loading label="Cargando la bitácora…" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : items.length === 0 ? (
        <Empty title="Sin eventos con esos filtros" />
      ) : (
        <>
          <Table caption="Eventos de la bitácora">
            <THead>
              <tr>
                <Th>Fecha</Th>
                <Th>Evento</Th>
                <Th>Usuario</Th>
                <Th>IP</Th>
                <Th>Ruta</Th>
                <Th>Detalle</Th>
              </tr>
            </THead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id}>
                  <Td className="whitespace-nowrap">{formatDateTime(e.created_at)}</Td>
                  <Td className="font-mono text-sm">{e.event_type}</Td>
                  <Td className="font-mono text-xs break-all">{e.user_id ?? "—"}</Td>
                  <Td className="font-mono text-sm">{e.ip_block ?? "—"}</Td>
                  <Td className="font-mono text-sm break-all">{e.path ?? "—"}</Td>
                  <Td className="max-w-md font-mono text-xs break-all">
                    {detailText(e.detail).slice(0, 500)}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="flex items-center gap-3">
            {q.hasNextPage ? (
              <Button busy={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
                Cargar más
              </Button>
            ) : (
              <span className="text-ink-soft">No hay más eventos.</span>
            )}
            <span className="text-ink-soft text-sm" aria-live="polite">
              {items.length} eventos
            </span>
          </div>
        </>
      )}
    </main>
  );
}
