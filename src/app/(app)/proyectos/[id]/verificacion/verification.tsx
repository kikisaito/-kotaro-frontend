"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useState } from "react";
import { Button, buttonClass } from "@/components/ui/button";
import { CodeBlock, CopyButton } from "@/components/ui/code";
import { ErrorState, Loading, Notice } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/i18n/errors";
import { reasonText, VERIFICATION_REASONS } from "@/i18n/reasons";
import { api, ApiError } from "@/lib/api/client";
import { keys, useProject, useVerification } from "@/lib/api/queries";
import { formatDateTime } from "@/lib/format";

type Method = "file" | "dns" | "lab";

function Failure({ error }: { error: ApiError }) {
  const reason = error.detail("reason");
  const found = error.details.found;
  return (
    <ErrorState error={error} compact>
      <p>{reasonText(VERIFICATION_REASONS, reason, errorMessage(error.code, error.status))}</p>
      {found !== undefined && found !== null && found !== "" ? (
        // Lo que devolvió un servidor ajeno: texto, recortado.
        <CodeBlock label="Lo que se encontró" value={String(found).slice(0, 2000)} copy={false} limit={500} />
      ) : null}
    </ErrorState>
  );
}

export function VerificationScreen({ id }: { id: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const project = useProject(id);
  const v = useVerification(id);
  const [busy, setBusy] = useState<Method>();
  const [error, setError] = useState<{ method: Method; error: unknown }>();

  async function check(method: Method) {
    setBusy(method);
    setError(undefined);
    try {
      await api.POST("/projects/{project_id}/verification/check", {
        params: { path: { project_id: id } },
        body: { method },
      });
      await qc.invalidateQueries({ queryKey: ["project", id] });
      await qc.invalidateQueries({ queryKey: keys.projects });
      toast({ title: "Propiedad verificada", tone: "ok" });
    } catch (e) {
      setError({ method, error: e });
    } finally {
      setBusy(undefined);
    }
  }

  const result = (method: Method) =>
    error?.method === method ? (
      error.error instanceof ApiError && error.error.code === "verification_failed" ? (
        <Failure error={error.error} />
      ) : (
        <ErrorState error={error.error} compact />
      )
    ) : null;

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-extrabold">Verificación de propiedad</h1>
        <p className="text-ink-soft max-w-prose">
          Antes de enviar una sola petición, demuestra que controlas{" "}
          <code className="font-mono">{project.data?.host}</code>. Kotaro lo vuelve a comprobar antes de cada
          ejecución, y cambiar el servidor del proyecto obliga a verificar de nuevo.
        </p>
      </div>
      {v.isPending ? (
        <Loading />
      ) : v.isError ? (
        <ErrorState error={v.error} onRetry={() => v.refetch()} />
      ) : v.data.status === "verified" ? (
        <Notice tone="ok" title="Propiedad verificada">
          <p>
            Con el método{" "}
            {v.data.method === "dns" ? "DNS" : v.data.method === "lab" ? "de laboratorio" : "del archivo"},{" "}
            {formatDateTime(v.data.verified_at)}.
          </p>
          <Link href={`/proyectos/${id}/contrato`} className={`${buttonClass("primary", "sm")} mt-3`}>
            Siguiente: el contrato
          </Link>
        </Notice>
      ) : (
        <Tabs
          label="Métodos de verificación"
          defaultValue={v.data.methods.lab.available ? "lab" : "file"}
          tabs={[
            {
              value: "file",
              label: "Archivo",
              content: (
                <div className="flex max-w-3xl flex-col gap-4">
                  <ol className="flex list-decimal flex-col gap-3 pl-6">
                    <li>
                      Publica un archivo de texto en esta URL exacta, accesible sin iniciar sesión:
                      <span className="mt-1 flex flex-wrap items-center gap-2">
                        <code className="bg-surface-2 rounded px-2 py-1 font-mono break-all">
                          {v.data.methods.file.url}
                        </code>
                        <CopyButton value={v.data.methods.file.url} label="Copiar la URL" />
                      </span>
                    </li>
                    <li>
                      Con este contenido, y nada más:
                      <span className="mt-1 flex flex-wrap items-center gap-2">
                        <code className="bg-surface-2 rounded px-2 py-1 font-mono break-all">
                          {v.data.methods.file.content}
                        </code>
                        <CopyButton value={v.data.methods.file.content} label="Copiar el contenido" />
                      </span>
                    </li>
                  </ol>
                  {result("file")}
                  <div>
                    <Button
                      variant="primary"
                      busy={busy === "file"}
                      disabled={!!busy}
                      onClick={() => check("file")}
                    >
                      Comprobar el archivo
                    </Button>
                  </div>
                </div>
              ),
            },
            {
              value: "dns",
              label: "Registro DNS",
              content: (
                <div className="flex max-w-3xl flex-col gap-4">
                  <p>Crea un registro en el DNS de tu dominio:</p>
                  <dl className="grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
                    <dt className="text-ink-soft">Nombre</dt>
                    <dd className="font-mono break-all">{v.data.methods.dns.name}</dd>
                    <dt className="text-ink-soft">Tipo</dt>
                    <dd className="font-mono">{v.data.methods.dns.type}</dd>
                    <dt className="text-ink-soft">Valor</dt>
                    <dd className="flex flex-wrap items-center gap-2">
                      <code className="bg-surface-2 rounded px-2 py-1 font-mono break-all">
                        {v.data.methods.dns.value}
                      </code>
                      <CopyButton value={v.data.methods.dns.value} label="Copiar el valor" />
                    </dd>
                  </dl>
                  <p className="text-ink-soft text-sm">
                    Los cambios de DNS pueden tardar unos minutos en verse.
                  </p>
                  {result("dns")}
                  <div>
                    <Button
                      variant="primary"
                      busy={busy === "dns"}
                      disabled={!!busy}
                      onClick={() => check("dns")}
                    >
                      Comprobar el DNS
                    </Button>
                  </div>
                </div>
              ),
            },
            ...(v.data.methods.lab.available
              ? [
                  {
                    value: "lab",
                    label: "Laboratorio",
                    content: (
                      <div className="flex max-w-3xl flex-col gap-4">
                        <p>
                          Este proyecto apunta a una API del laboratorio de Kotaro (solo en desarrollo). No
                          hace falta publicar nada.
                        </p>
                        {result("lab")}
                        <div>
                          <Button
                            variant="primary"
                            busy={busy === "lab"}
                            disabled={!!busy}
                            onClick={() => check("lab")}
                          >
                            Verificar el laboratorio
                          </Button>
                        </div>
                      </div>
                    ),
                  },
                ]
              : []),
          ]}
        />
      )}
    </main>
  );
}
