import { describe, expect, it } from "vitest";
import { projectSteps } from "@/app/(app)/proyectos/[id]/steps";
import { planConfirmSuggested } from "@/app/(app)/proyectos/[id]/politica/bulk";
import {
  credentialBody,
  draftTouched,
  EMPTY_DRAFT,
  validateIdentity,
} from "@/app/(app)/proyectos/[id]/identidades/credential";
import { contractType } from "@/app/(app)/proyectos/[id]/contrato/contract";
import type { Identity, Operation, OperationList, Project } from "@/lib/api/types";

function project(over: Partial<Project> = {}): Project {
  return {
    id: "p",
    name: "API",
    description: null,
    base_url: "https://api.example.com",
    host: "api.example.com",
    is_lab: false,
    verification: { status: "pending", method: null, verified_at: null },
    created_at: "2026-11-29T00:00:00Z",
    updated_at: "2026-11-29T00:00:00Z",
    summary: {
      open_findings: { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0 },
      last_run: null,
      concluded: false,
    },
    ...over,
  };
}

const ops = (total: number, confirmed: number): OperationList => ({
  items: [],
  summary: { total, confirmed, pending: total - confirmed },
});

function identity(over: Partial<Identity>): Identity {
  return {
    id: "i",
    name: "A",
    role: "user",
    role_label: null,
    auth_type: "bearer",
    anonymous: false,
    credential_suffix: null,
    field_name: null,
    login_operation_id: null,
    status: "active",
    resources: 0,
    last_tested_at: null,
    last_test_status_code: null,
    ...over,
  };
}

const state = (steps: ReturnType<typeof projectSteps>, slug: string) => steps.find((s) => s.slug === slug)!;

describe("recorrido del proyecto", () => {
  it("un proyecto nuevo: verificar en curso, ejecutar bloqueado", () => {
    const s = projectSteps(project(), undefined, undefined);
    expect(state(s, "verificacion").state).toBe("current");
    expect(state(s, "ejecuciones")).toMatchObject({ state: "blocked", note: "Verifica la API primero" });
  });

  it("verificado con la política a medias", () => {
    const s = projectSteps(
      project({ verification: { status: "verified", method: "lab", verified_at: "x" } }),
      ops(14, 3),
      [],
    );
    expect(state(s, "verificacion").state).toBe("done");
    expect(state(s, "contrato").state).toBe("done");
    expect(state(s, "politica")).toMatchObject({ state: "current", note: "3 de 14 confirmadas" });
    expect(state(s, "ejecuciones").state).toBe("todo");
  });

  it("avisa si no hay dos identidades con recursos", () => {
    const s = projectSteps(project(), ops(1, 1), [
      identity({ anonymous: true }),
      identity({ id: "a", resources: 3 }),
    ]);
    expect(state(s, "identidades")).toMatchObject({
      state: "done",
      note: "Acceso a objetos necesita dos con recursos",
    });
  });

  it("concluido", () => {
    const s = projectSteps(
      project({
        verification: { status: "verified", method: "file", verified_at: "x" },
        summary: {
          open_findings: { critical: 0, high: 0, medium: 0, low: 0, info: 0, total: 0 },
          last_run: { number: 2, status: "completed", created_at: "x", finished_at: "y" },
          concluded: true,
        },
      }),
      ops(3, 3),
      [identity({ resources: 1 }), identity({ id: "b", resources: 1 })],
    );
    expect(s.every((x) => x.state === "done")).toBe(true);
  });
});

function op(id: string, suggested: string | null, owner: string | null = null): Operation {
  return {
    id,
    method: "GET",
    path: `/${id}`,
    normalized_path: `/${id}`,
    operation_id: null,
    suggested_policy: suggested,
    policy: null,
    confirmed: false,
    owner_field: owner,
    resource_parameters: [],
    retired: false,
    declares_security: true,
    parameters: [],
  };
}

describe("confirmar la sugerida en bloque", () => {
  it("agrupa por política y aparta las de propiedad sin campo del dueño", () => {
    const plan = planConfirmSuggested([
      op("a", "authenticated"),
      op("b", "authenticated"),
      op("c", "public"),
      op("d", "owner_only"),
      op("e", "owner_only", "owner"),
      op("f", null),
      op("g", "inventada"),
    ]);
    expect(plan.groups).toEqual([
      { policy: "authenticated", ids: ["a", "b"] },
      { policy: "public", ids: ["c"] },
      { policy: "owner_only", ids: ["e"] },
    ]);
    expect(plan.needOwner.map((o) => o.id)).toEqual(["d"]);
    expect(plan.noSuggestion.map((o) => o.id)).toEqual(["f", "g"]);
  });
});

describe("credenciales de las identidades", () => {
  it("solo manda los campos de su tipo", () => {
    const d = {
      ...EMPTY_DRAFT,
      token: "t",
      value: "v",
      username: "u",
      password: "p",
      token_field: "data.token",
    };
    expect(credentialBody("bearer", d)).toEqual({ token: "t" });
    expect(credentialBody("header", d)).toEqual({ value: "v" });
    expect(credentialBody("login", d)).toEqual({ username: "u", password: "p", token_field: "data.token" });
  });

  it("al editar, sin escribir nada no se toca la credencial", () => {
    expect(draftTouched("bearer", EMPTY_DRAFT)).toBe(false);
    expect(draftTouched("login", { ...EMPTY_DRAFT, password: "x" })).toBe(true);
    expect(
      validateIdentity({
        type: "bearer",
        draft: EMPTY_DRAFT,
        fieldName: "",
        loginOperation: "",
        creating: false,
      }),
    ).toEqual({});
  });

  it("rechaza cabeceras que pone el motor y saltos de línea", () => {
    const base = { draft: { ...EMPTY_DRAFT, value: "x" }, loginOperation: "", creating: true };
    expect(
      validateIdentity({ ...base, type: "header", fieldName: "X-Forwarded-For" }).field_name,
    ).toBeDefined();
    expect(validateIdentity({ ...base, type: "header", fieldName: "Cookie" }).field_name).toBeDefined();
    expect(validateIdentity({ ...base, type: "header", fieldName: "X-API-Key" })).toEqual({});
    expect(
      validateIdentity({
        ...base,
        type: "header",
        fieldName: "X-API-Key",
        draft: { ...EMPTY_DRAFT, value: "a\r\nb" },
      }).value,
    ).toBeDefined();
  });

  it("el login necesita su operación y el usuario y la contraseña", () => {
    const e = validateIdentity({
      type: "login",
      draft: EMPTY_DRAFT,
      fieldName: "",
      loginOperation: "",
      creating: true,
    });
    expect(Object.keys(e).sort()).toEqual(["login_operation_id", "username"]);
  });
});

describe("tipo del contrato al subirlo", () => {
  it("por la extensión o por el contenido", () => {
    expect(contractType("api.json", "")).toBe("application/json");
    expect(contractType("api.yml", "{")).toBe("application/yaml");
    expect(contractType("", '  {"openapi": "3.0.0"}')).toBe("application/json");
    expect(contractType("", "openapi: 3.0.0")).toBe("application/yaml");
  });
});
