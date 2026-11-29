"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useRef, useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { TextArea, TextField } from "@/components/ui/field";
import { Empty, ErrorState, Loading, Notice } from "@/components/ui/states";
import { Table, Td, THead, Th } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { api, bffFetch } from "@/lib/api/client";
import { useContracts, useProject } from "@/lib/api/queries";
import type { ContractImport } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { DiffView, ImportError, WarningsView } from "./contract-parts";

const MAX_BYTES = 5 * 1024 * 1024;

/** El tipo que se manda: por la extensión, y si no, por el primer carácter. */
export function contractType(name: string, text: string): "application/json" | "application/yaml" {
  if (/\.json$/i.test(name)) return "application/json";
  if (/\.ya?ml$/i.test(name)) return "application/yaml";
  return text.trimStart().startsWith("{") ? "application/json" : "application/yaml";
}

export function ContractScreen({ id }: { id: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const project = useProject(id);
  const versions = useContracts(id);
  const [result, setResult] = useState<ContractImport>();
  const [error, setError] = useState<unknown>();
  const [busy, setBusy] = useState(false);
  const [pasted, setPasted] = useState("");
  const [url, setUrl] = useState("");
  const [localError, setLocalError] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);

  async function done(r: ContractImport) {
    setResult(r);
    await qc.invalidateQueries({ queryKey: ["project", id] });
    toast({ title: `Contrato importado: versión ${r.number}`, tone: "ok" });
  }

  async function upload(body: string | Blob, type: string) {
    setBusy(true);
    setError(undefined);
    setResult(undefined);
    try {
      const res = await bffFetch(`/projects/${id}/contracts`, {
        method: "POST",
        headers: { "Content-Type": type, Accept: "application/json" },
        body,
      });
      await done((await res.json()) as ContractImport);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  async function fromFile() {
    setLocalError(undefined);
    const file = fileRef.current?.files?.[0];
    if (!file) return setLocalError("Elige un archivo.");
    if (file.size > MAX_BYTES) return setLocalError("El archivo pasa de 5 MB.");
    const head = await file.slice(0, 64).text();
    await upload(file, contractType(file.name, head));
  }

  async function fromUrl() {
    setBusy(true);
    setError(undefined);
    setResult(undefined);
    try {
      const { data } = await api.POST("/projects/{project_id}/contracts/import-url", {
        params: { path: { project_id: id } },
        body: { url },
      });
      await done(data!);
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main id="contenido" className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">Contrato</h1>
        <p className="text-ink-soft max-w-prose">
          El OpenAPI 3.0 o 3.1 de tu API: de él salen las operaciones que Kotaro prueba. Cada importación es
          una versión nueva; las operaciones conservan su política entre versiones.
        </p>
      </div>

      <section aria-labelledby="importar" className="flex flex-col gap-4">
        <h2 id="importar" className="text-xl font-bold">
          Importar
        </h2>
        <Tabs
          label="Cómo importar el contrato"
          tabs={[
            {
              value: "file",
              label: "Archivo",
              content: (
                <div className="flex max-w-xl flex-col gap-3">
                  <TextField
                    ref={fileRef}
                    label="Archivo OpenAPI"
                    type="file"
                    accept=".yaml,.yml,.json,application/json,application/yaml"
                    hint="YAML o JSON, hasta 5 MB."
                    error={localError}
                    className="py-1.5"
                  />
                  <div>
                    <Button variant="primary" busy={busy} onClick={fromFile}>
                      Importar el archivo
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              value: "paste",
              label: "Pegar",
              content: (
                <div className="flex max-w-3xl flex-col gap-3">
                  <TextArea
                    label="Contenido del contrato"
                    className="min-h-64 font-mono text-sm"
                    spellCheck={false}
                    value={pasted}
                    onChange={(e) => setPasted(e.target.value)}
                  />
                  <div>
                    <Button
                      variant="primary"
                      busy={busy}
                      disabled={!pasted.trim()}
                      onClick={() => upload(pasted, contractType("", pasted))}
                    >
                      Importar el texto
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              value: "url",
              label: "Desde una URL",
              content: (
                <div className="flex max-w-xl flex-col gap-3">
                  <TextField
                    label="URL del contrato"
                    inputMode="url"
                    spellCheck={false}
                    placeholder="https://api.ejemplo.com/openapi.yaml"
                    hint="Puede estar en otro servidor, nunca en una red interna."
                    className="font-mono"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                  />
                  <div>
                    <Button
                      variant="primary"
                      busy={busy}
                      disabled={!/^https?:\/\//i.test(url)}
                      onClick={fromUrl}
                    >
                      Importar desde la URL
                    </Button>
                  </div>
                </div>
              ),
            },
          ]}
        />
        {error ? <ImportError error={error} /> : null}
        {result ? (
          <div className="border-ok bg-surface flex flex-col gap-4 rounded-[var(--radius-panel)] border-l-4 p-5">
            <p className="font-bold">
              Versión {result.number}: {result.title ?? "sin título"} · OpenAPI {result.openapi_version} ·{" "}
              {result.operations} operaciones
            </p>
            <WarningsView warnings={result.warnings} />
            <DiffView diff={result.diff} />
            <div>
              <Link href={`/proyectos/${id}/politica`} className={buttonClass("primary", "sm")}>
                Siguiente: confirmar la política
              </Link>
            </div>
          </div>
        ) : null}
      </section>

      <section aria-labelledby="versiones" className="flex flex-col gap-4">
        <h2 id="versiones" className="text-xl font-bold">
          Versiones
        </h2>
        {versions.isPending ? (
          <Loading rows={2} />
        ) : versions.isError ? (
          <ErrorState error={versions.error} onRetry={() => versions.refetch()} />
        ) : versions.data.items.length === 0 ? (
          <Empty title="Todavía no hay contrato">
            {project.data?.verification.status !== "verified"
              ? "Puedes subirlo ya; para importarlo desde una URL de tu API conviene verificarla primero."
              : "Súbelo con cualquiera de los tres métodos de arriba."}
          </Empty>
        ) : (
          <Table caption="Versiones del contrato">
            <THead>
              <tr>
                <Th>Versión</Th>
                <Th>Origen</Th>
                <Th>OpenAPI</Th>
                <Th>Operaciones</Th>
                <Th>Avisos</Th>
                <Th>Fecha</Th>
                <Th>sha256</Th>
              </tr>
            </THead>
            <tbody>
              {versions.data.items.map((v) => (
                <tr key={v.number}>
                  <Td>
                    <Link href={`/proyectos/${id}/contrato/${v.number}`} className="font-semibold">
                      #{v.number}
                    </Link>
                  </Td>
                  <Td>{v.source === "url" ? "URL" : v.source === "file" ? "Archivo" : v.source}</Td>
                  <Td>{v.openapi_version}</Td>
                  <Td className="tabular-nums">{v.operations}</Td>
                  <Td className="tabular-nums">{v.warnings}</Td>
                  <Td>{formatDateTime(v.created_at)}</Td>
                  <Td>
                    <code className="font-mono text-sm" title={v.sha256}>
                      {v.sha256.slice(0, 12)}
                    </code>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
      {project.data && project.data.verification.status !== "verified" ? (
        <Notice tone="warn">
          El proyecto aún no está verificado: <Link href={`/proyectos/${id}/verificacion`}>verifícalo</Link>{" "}
          antes de ejecutar.
        </Notice>
      ) : null}
    </main>
  );
}
