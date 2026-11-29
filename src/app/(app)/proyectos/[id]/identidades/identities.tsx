"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "@/components/ui/link";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { ConfirmDanger } from "@/components/ui/dialog";
import { ErrorState, Loading, Notice } from "@/components/ui/states";
import { Table, Td, THead, Th } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/i18n/errors";
import { api, ApiError } from "@/lib/api/client";
import { useIdentities, useOperations, useProject } from "@/lib/api/queries";
import type { Identity } from "@/lib/api/types";
import { formatRelative } from "@/lib/format";
import { IdentityForm } from "./identity-form";
import { Discovery } from "./discovery";

const ROLE: Record<string, string> = { admin: "Administración", user: "Usuario", other: "Otro" };
const AUTH: Record<string, string> = {
  login: "Login automático",
  bearer: "Token",
  cookie: "Cookie",
  header: "Cabecera",
  none: "Sin credencial",
};

type TestResult = { ok: boolean; status_code: number | null; reason: string | null; operation: string };

export function IdentitiesScreen({ id }: { id: string }) {
  const qc = useQueryClient();
  const toast = useToast();
  const project = useProject(id);
  const q = useIdentities(id);
  const ops = useOperations(id);
  const [editing, setEditing] = useState<Identity | "new">();
  const [testing, setTesting] = useState<string>();
  const [tests, setTests] = useState<Record<string, TestResult | { error: unknown }>>({});
  const [deleteError, setDeleteError] = useState<string>();
  const verified = project.data?.verification.status === "verified";

  const refresh = () => qc.invalidateQueries({ queryKey: ["project", id] });

  async function test(i: Identity) {
    setTesting(i.id);
    try {
      const { data } = await api.POST("/projects/{project_id}/identities/{identity_id}/test", {
        params: { path: { project_id: id, identity_id: i.id } },
        body: {},
      });
      setTests((t) => ({ ...t, [i.id]: data! }));
    } catch (e) {
      setTests((t) => ({ ...t, [i.id]: { error: e } }));
    } finally {
      setTesting(undefined);
      await refresh();
    }
  }

  const people = (q.data?.items ?? []).filter((i) => !i.anonymous);
  const withResources = people.filter((i) => i.resources > 0).length;
  const hasAdmin = people.some((i) => i.role === "admin");

  return (
    <main id="contenido" className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-extrabold">Identidades</h1>
          <p className="text-ink-soft max-w-prose">
            Las cuentas de prueba con las que Kotaro llama a tu API. Con dos o más, comprueba que una no
            llegue a lo de otra.
          </p>
        </div>
        <Button variant="primary" onClick={() => setEditing("new")}>
          Nueva identidad
        </Button>
      </div>

      {q.isPending ? (
        <Loading />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <>
          {people.length > 0 && withResources < 2 ? (
            <Notice tone="warn">
              El módulo de acceso a objetos (BOLA) necesita al menos dos identidades con recursos.
            </Notice>
          ) : null}
          {people.length > 0 && !hasAdmin ? (
            <Notice>El módulo de acceso a funciones (BFLA) necesita una identidad de administración.</Notice>
          ) : null}
          {deleteError ? (
            <ErrorState error={new ApiError({ status: 409, code: "conflict", title: "" })} compact>
              <p>{deleteError}</p>
            </ErrorState>
          ) : null}
          <Table caption="Identidades del proyecto">
            <THead>
              <tr>
                <Th>Nombre</Th>
                <Th>Rol</Th>
                <Th>Credencial</Th>
                <Th>Estado</Th>
                <Th>Recursos</Th>
                <Th>Última prueba</Th>
                <Th>
                  <span className="sr-only">Acciones</span>
                </Th>
              </tr>
            </THead>
            <tbody>
              {q.data.items.map((i) => {
                const t = tests[i.id];
                return (
                  <tr key={i.id}>
                    <Td className="font-semibold">{i.anonymous ? "Anónima" : i.name}</Td>
                    <Td>
                      {i.anonymous
                        ? "—"
                        : i.role === "other" && i.role_label
                          ? i.role_label
                          : (ROLE[i.role] ?? i.role)}
                    </Td>
                    <Td>
                      {i.anonymous ? (
                        <span className="text-ink-soft">Sin credencial</span>
                      ) : (
                        <>
                          {AUTH[i.auth_type] ?? i.auth_type}
                          {i.credential_suffix ? (
                            <span className="text-ink-soft font-mono"> ••••{i.credential_suffix}</span>
                          ) : null}
                        </>
                      )}
                    </Td>
                    <Td>
                      {i.status === "active" ? (
                        <Badge tone="ok">Activa</Badge>
                      ) : i.status === "expired_credential" ? (
                        <Badge tone="danger">Credencial vencida</Badge>
                      ) : (
                        <Badge tone="neutral">{i.status}</Badge>
                      )}
                    </Td>
                    <Td>
                      {i.anonymous ? (
                        "—"
                      ) : (
                        <Link href={`/proyectos/${id}/identidades/${i.id}`}>{i.resources} recursos</Link>
                      )}
                    </Td>
                    <Td>
                      {t && "error" in t ? (
                        <span className="text-danger text-sm">
                          {t.error instanceof ApiError
                            ? errorMessage(t.error.code, t.error.status)
                            : "No se pudo probar."}
                        </span>
                      ) : t ? (
                        <span className={t.ok ? "text-ok text-sm" : "text-danger text-sm"}>
                          {t.ok ? "Funciona" : "No funciona"}: {t.operation} respondió{" "}
                          {t.status_code ?? "nada"}
                          {t.reason ? ` (${t.reason})` : ""}
                        </span>
                      ) : i.last_tested_at ? (
                        <span className="text-sm">
                          {i.last_test_status_code ?? "—"} · {formatRelative(i.last_tested_at)}
                        </span>
                      ) : (
                        <span className="text-ink-soft text-sm">Sin probar</span>
                      )}
                    </Td>
                    <Td>
                      {i.anonymous ? null : (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            busy={testing === i.id}
                            disabled={!verified}
                            title={verified ? undefined : "Verifica el proyecto primero"}
                            onClick={() => test(i)}
                          >
                            Probar
                          </Button>
                          <Button size="sm" onClick={() => setEditing(i)}>
                            Editar
                          </Button>
                          <ConfirmDanger
                            title={`Borrar ${i.name}`}
                            description="Se borra su credencial y sus recursos, y se cierran sus hallazgos abiertos."
                            actionLabel="Borrar identidad"
                            trigger={
                              <Button size="sm" variant="ghost">
                                Borrar…
                              </Button>
                            }
                            onConfirm={async () => {
                              setDeleteError(undefined);
                              try {
                                await api.DELETE("/projects/{project_id}/identities/{identity_id}", {
                                  params: { path: { project_id: id, identity_id: i.id } },
                                });
                                toast({ title: "Identidad borrada", tone: "ok" });
                              } catch (e) {
                                setDeleteError(
                                  e instanceof ApiError
                                    ? errorMessage(e.code, e.status)
                                    : "No se pudo borrar.",
                                );
                              }
                              await refresh();
                            }}
                          />
                        </div>
                      )}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
          {!verified ? (
            <Notice tone="warn">
              Probar credenciales y descubrir recursos envía peticiones a tu API:{" "}
              <Link href={`/proyectos/${id}/verificacion`}>verifica el proyecto</Link> primero.
            </Notice>
          ) : (
            <Discovery projectId={id} identities={people} />
          )}
          {people.length > 0 ? (
            <div>
              <Link href={`/proyectos/${id}/ejecuciones`} className={buttonClass("primary")}>
                Siguiente: ejecutar
              </Link>
            </div>
          ) : null}
        </>
      )}
      {editing ? (
        <IdentityForm
          projectId={id}
          identity={editing === "new" ? undefined : editing}
          operations={ops.data?.items ?? []}
          onClose={async (changed) => {
            const was = editing;
            setEditing(undefined);
            if (changed) {
              await refresh();
              toast({ title: was === "new" ? "Identidad creada" : "Cambios guardados", tone: "ok" });
            }
          }}
        />
      ) : null}
    </main>
  );
}
