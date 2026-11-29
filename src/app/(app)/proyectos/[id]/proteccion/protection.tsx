"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Empty, ErrorState, Loading, Notice } from "@/components/ui/states";
import { Table, Td, THead, Th } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { keys, useRuns } from "@/lib/api/queries";
import { download, sha256Hex } from "@/lib/download";
import { formatDateTime } from "@/lib/format";

// Paquete de protección (fase 9): gateway Nginx con las mitigaciones de los hallazgos
// de una ejecución completada, SIEM y reglas de alerta. Determinista: la misma
// ejecución da siempre el mismo sha256 (X-Package-SHA256), que se comprueba aquí.

export function ProtectionScreen({ id }: { id: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const runs = useRuns(id);
  const packages = useQuery({
    queryKey: keys.packages(id),
    queryFn: async () =>
      (await api.GET("/projects/{project_id}/protection-packages", { params: { path: { project_id: id } } }))
        .data!,
  });
  const completed = (runs.data?.items ?? []).filter((r) => r.status === "completed");
  const [run, setRun] = useState<string>();
  const chosen = run ?? (completed[0] ? String(completed[0].number) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [last, setLast] = useState<{ declared: string | null; computed: string; name: string }>();

  async function generate() {
    setBusy(true);
    setError(undefined);
    setLast(undefined);
    try {
      const { blob, res, name } = await download(
        `/projects/${id}/runs/${chosen}/protection-package`,
        `kotaro-proteccion-${chosen}.zip`,
        { method: "POST" },
      );
      const computed = await sha256Hex(blob);
      setLast({ declared: res.headers.get("x-package-sha256"), computed, name });
      await qc.invalidateQueries({ queryKey: keys.packages(id) });
      toast({ title: "Paquete descargado", tone: "ok" });
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="contenido" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">Paquete de protección</h1>
        <p className="text-ink-soft max-w-prose">
          Un gateway Nginx endurecido con las mitigaciones que piden los hallazgos de una ejecución, el SIEM
          (Vector, Loki y Alertmanager) y sus reglas de alerta, listos para desplegar delante de tu API. Lo
          que se corrige en el código queda explicado en su LEEME.md. Los falsos positivos aceptados no
          cuentan.
        </p>
      </div>

      {runs.isPending ? (
        <Loading rows={1} />
      ) : completed.length === 0 ? (
        <Empty title="Necesitas una ejecución completada">
          El paquete se genera a partir de una ejecución que terminó de evaluar todo.
        </Empty>
      ) : (
        <section aria-labelledby="generar" className="flex flex-col gap-4">
          <h2 id="generar" className="text-xl font-bold">
            Generar
          </h2>
          <div className="flex flex-wrap items-end gap-3">
            <Select label="Ejecución" value={chosen} onChange={(e) => setRun(e.target.value)}>
              {completed.map((r) => (
                <option key={r.number} value={r.number}>
                  #{r.number} · {formatDateTime(r.finished_at)}
                </option>
              ))}
            </Select>
            <Button variant="primary" busy={busy} onClick={generate}>
              Generar y descargar
            </Button>
          </div>
          {error ? <ErrorState error={error} compact /> : null}
          {last ? (
            <Notice
              tone={last.declared === last.computed ? "ok" : "danger"}
              title={
                last.declared === last.computed
                  ? "Descargado e íntegro"
                  : "El archivo no coincide con su huella"
              }
            >
              <p className="break-all">
                {last.name} · sha256 <code className="font-mono text-sm">{last.computed}</code>
              </p>
              {last.declared !== last.computed ? (
                <p>
                  La API declaró {last.declared ?? "ninguna huella"}. No lo despliegues: vuelve a descargarlo.
                </p>
              ) : null}
            </Notice>
          ) : null}
        </section>
      )}

      <section aria-labelledby="comprobar" className="flex flex-col gap-3">
        <h2 id="comprobar" className="text-xl font-bold">
          Comprobar que funciona
        </h2>
        <ol className="flex max-w-prose list-decimal flex-col gap-2 pl-6">
          <li>
            Descomprime el paquete y levántalo con <code className="font-mono">docker compose up -d</code>{" "}
            delante de tu API.
          </li>
          <li>
            Cambia la URL del proyecto a la del gateway en el <Link href={`/proyectos/${id}`}>resumen</Link>{" "}
            (tendrás que verificar de nuevo).
          </li>
          <li>
            <Link href={`/proyectos/${id}/verificacion`}>Verifica</Link> el nuevo servidor.
          </li>
          <li>
            Repite la ejecución desde las <Link href={`/proyectos/${id}/ejecuciones`}>ejecuciones</Link>.
          </li>
          <li>
            Los hallazgos que cubre el gateway deberían quedar <strong>resueltos</strong>; los de código,
            abiertos.
          </li>
        </ol>
      </section>

      <section aria-labelledby="historial" className="flex flex-col gap-3">
        <h2 id="historial" className="text-xl font-bold">
          Paquetes generados
        </h2>
        {packages.isPending ? (
          <Loading rows={1} />
        ) : packages.isError ? (
          <ErrorState error={packages.error} onRetry={() => packages.refetch()} />
        ) : packages.data.items.length === 0 ? (
          <p className="text-ink-soft">Todavía ninguno.</p>
        ) : (
          <Table caption="Paquetes de protección generados">
            <THead>
              <tr>
                <Th>Ejecución</Th>
                <Th>Mitigaciones</Th>
                <Th>Hallazgos</Th>
                <Th>Plantilla</Th>
                <Th>sha256</Th>
                <Th>Fecha</Th>
              </tr>
            </THead>
            <tbody>
              {packages.data.items.map((p) => (
                <tr key={p.id}>
                  <Td>#{p.run}</Td>
                  <Td className="text-sm">{p.mitigations.join(", ") || "—"}</Td>
                  <Td className="tabular-nums">{p.findings}</Td>
                  <Td>{p.template_version}</Td>
                  <Td>
                    <code className="font-mono text-sm" title={p.sha256}>
                      {p.sha256.slice(0, 16)}
                    </code>
                  </Td>
                  <Td>{formatDateTime(p.created_at)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
    </main>
  );
}
