"use client";

import { useState, type ReactNode } from "react";
import { ProjectRail } from "@/components/layout/project-rail";
import { Wordmark } from "@/components/layout/wordmark";
import {
  FindingStatusBadge,
  RunStatusBadge,
  SeverityBadge,
  VerdictBadge,
  VerificationBadge,
} from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CodeBlock, Endpoint } from "@/components/ui/code";
import { ConfirmDanger, Dialog } from "@/components/ui/dialog";
import { Checkbox, RadioGroup, Select, TextArea, TextField } from "@/components/ui/field";
import { Menu, MenuItem } from "@/components/ui/menu";
import { Stamp } from "@/components/ui/stamp";
import { Empty, ErrorState, Loading, Notice, Progress } from "@/components/ui/states";
import { SortTh, Table, Td, THead, Th } from "@/components/ui/table";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { ApiError } from "@/lib/api/problem";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={title} className="border-line flex flex-col gap-4 border-t pt-6">
      <h2 id={title} className="text-xl font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}

const EVIDENCE = `GET /books/v1/secret-book HTTP/1.1
Authorization: Bearer ••••x9Qk

HTTP/1.1 200 OK
{"book_title":"secret-book","owner":"usuario-b","secret":"<script>alert(1)</script>"}`;

export function Catalog() {
  const toast = useToast();
  const [radio, setRadio] = useState("owner_only");
  const [sort, setSort] = useState<"ascending" | "descending">("descending");
  return (
    <main id="contenido" className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-10">
      <div className="flex flex-col gap-2">
        <Wordmark />
        <h1 className="text-3xl font-extrabold">Catálogo de componentes</h1>
        <p className="text-ink-soft max-w-prose">
          Cada componente en sus estados. Las pruebas de accesibilidad recorren esta página en los dos temas.
        </p>
      </div>

      <Section title="Botones">
        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Crear proyecto</Button>
          <Button>Importar contrato</Button>
          <Button variant="ghost">Cancelar</Button>
          <Button variant="danger">Borrar proyecto</Button>
          <Button variant="primary" busy>
            Comprobando
          </Button>
          <Button disabled>No disponible</Button>
          <Button size="sm">Pequeño</Button>
        </div>
      </Section>

      <Section title="Estado">
        <div className="flex flex-wrap gap-2">
          {["critical", "high", "medium", "low", "info", "nueva_severidad"].map((s) => (
            <SeverityBadge key={s} value={s} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {["new", "persistent", "regression", "resolved", "accepted"].map((s) => (
            <FindingStatusBadge key={s} value={s} />
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {["queued", "running", "completed", "cancelled", "failed"].map((s) => (
            <RunStatusBadge key={s} value={s} />
          ))}
          {["pass", "fail", "skipped", "error"].map((s) => (
            <VerdictBadge key={s} value={s} />
          ))}
          <VerificationBadge value="pending" />
          <VerificationBadge value="verified" />
        </div>
        <div className="flex flex-wrap gap-3">
          <Stamp state="done" />
          <Stamp state="current" />
          <Stamp state="todo" />
          <Stamp state="blocked" />
        </div>
      </Section>

      <Section title="Recorrido del proyecto">
        <div className="max-w-xs">
          <ProjectRail
            projectId="demo"
            name="API de libros"
            steps={[
              { slug: "verificacion", label: "Verificar", state: "done" },
              { slug: "contrato", label: "Contrato", state: "done" },
              {
                slug: "politica",
                label: "Política",
                state: "current",
                note: "3 de 14 operaciones confirmadas",
              },
              { slug: "identidades", label: "Identidades", state: "todo" },
              {
                slug: "ejecuciones",
                label: "Ejecutar",
                state: "blocked",
                note: "Confirma la política primero",
              },
              { slug: "hallazgos", label: "Hallazgos", state: "todo" },
            ]}
          />
        </div>
      </Section>

      <Section title="Formularios">
        <form className="grid max-w-xl gap-4" onSubmit={(e) => e.preventDefault()}>
          <TextField label="Nombre del proyecto" required hint="Entre 1 y 100 caracteres." />
          <TextField label="URL base" defaultValue="http://localhost" error="Esa URL no se puede auditar." />
          <TextArea label="Descripción" hint="Opcional, hasta 500 caracteres." />
          <Select label="Política" defaultValue="authenticated">
            <option value="public">Pública</option>
            <option value="authenticated">Con sesión</option>
          </Select>
          <RadioGroup
            legend="Plantilla"
            name="plantilla"
            value={radio}
            onChange={setRadio}
            options={[
              { value: "owner_only", label: "Solo el dueño", hint: "Cada identidad ve solo sus recursos." },
              { value: "admin_only", label: "Solo administración" },
            ]}
          />
          <Checkbox
            label="Entiendo que estos módulos pueden escribir en mi API"
            hint="Se pide en cada ejecución."
          />
        </form>
      </Section>

      <Section title="Avisos y estados de pantalla">
        <Notice title="La seguridad que declara el contrato puede estar mal">
          Revisa la política sugerida antes de confirmarla.
        </Notice>
        <Notice tone="warn">Cambiar el host obliga a verificar de nuevo.</Notice>
        <Loading label="Cargando proyectos…" rows={2} />
        <Empty title="Todavía no tienes proyectos" action={<Button variant="primary">Crear proyecto</Button>}>
          Registra tu API, demuestra que es tuya y audítala.
        </Empty>
        <ErrorState
          error={
            new ApiError({
              status: 429,
              code: "account_locked",
              title: "",
              requestId: "8741e4122a562b93",
              retryAfter: 42,
            })
          }
          onRetry={() => undefined}
        />
        <ErrorState
          error={new ApiError({ status: 409, code: "algo_nuevo", title: "", requestId: "abc123def456" })}
        />
        <Progress value={62} label="Celdas evaluadas" />
      </Section>

      <Section title="Código y evidencia">
        <p>
          Operación: <Endpoint method="get" path="/books/v1/{book_title}" />
        </p>
        <CodeBlock label="Evidencia de la ocurrencia" value={EVIDENCE} />
        <CodeBlock label="Evidencia larga" value={"x".repeat(5000)} limit={300} />
      </Section>

      <Section title="Tabla">
        <Table caption="Hallazgos de ejemplo">
          <THead>
            <tr>
              <SortTh
                dir={sort}
                onSort={() => setSort((s) => (s === "ascending" ? "descending" : "ascending"))}
              >
                Severidad
              </SortTh>
              <Th>Hallazgo</Th>
              <Th>Estado</Th>
            </tr>
          </THead>
          <tbody>
            <tr>
              <Td>
                <SeverityBadge value="high" />
              </Td>
              <Td>Una identidad lee un recurso de otra</Td>
              <Td>
                <FindingStatusBadge value="persistent" />
              </Td>
            </tr>
            <tr>
              <Td>
                <SeverityBadge value="low" />
              </Td>
              <Td>Falta la cabecera Strict-Transport-Security</Td>
              <Td>
                <FindingStatusBadge value="resolved" />
              </Td>
            </tr>
          </tbody>
        </Table>
      </Section>

      <Section title="Superposiciones">
        <div className="flex flex-wrap gap-3">
          <Dialog
            title="Importar contrato"
            description="Sube el OpenAPI 3.0 o 3.1 de tu API."
            trigger={<Button>Abrir diálogo</Button>}
          >
            <p>Contenido del diálogo.</p>
          </Dialog>
          <ConfirmDanger
            title="Borrar el proyecto"
            description="Se borran sus contratos, identidades, ejecuciones y hallazgos. No se puede deshacer."
            confirmText="API de libros"
            actionLabel="Borrar proyecto"
            onConfirm={() => undefined}
            trigger={<Button variant="danger">Borrar…</Button>}
          />
          <Menu label="Acciones" trigger={<Button>Acciones</Button>}>
            <MenuItem onSelect={() => undefined}>Repetir ejecución</MenuItem>
            <MenuItem danger onSelect={() => undefined}>
              Cancelar ejecución
            </MenuItem>
          </Menu>
          <Tooltip content="Se volvió a probar y ya no aparece">
            <Button>¿Qué es «resuelto»?</Button>
          </Tooltip>
          <Button onClick={() => toast({ title: "Proyecto creado", tone: "ok" })}>Mostrar aviso</Button>
        </div>
        <Tabs
          label="Métodos de verificación"
          tabs={[
            {
              value: "file",
              label: "Archivo",
              content: <p>Sube el archivo a /.well-known/kotaro-verification.txt.</p>,
            },
            { value: "dns", label: "Registro DNS", content: <p>Crea un registro TXT.</p> },
          ]}
        />
      </Section>
    </main>
  );
}
