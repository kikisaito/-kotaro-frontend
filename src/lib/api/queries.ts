"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "./client";

// Consultas compartidas por las pantallas. Las claves empiezan por el proyecto, así
// una mutación puede invalidar todo lo de un proyecto de una vez: ["project", id].

export const keys = {
  projects: ["projects"] as const,
  project: (id: string) => ["project", id] as const,
  verification: (id: string) => ["project", id, "verification"] as const,
  contracts: (id: string) => ["project", id, "contracts"] as const,
  contract: (id: string, n: number) => ["project", id, "contracts", n] as const,
  operations: (id: string, retired = false) => ["project", id, "operations", { retired }] as const,
  identities: (id: string) => ["project", id, "identities"] as const,
  resources: (id: string, identity?: string) => ["project", id, "resources", { identity }] as const,
  runs: (id: string) => ["project", id, "runs"] as const,
  run: (id: string, n: number) => ["project", id, "runs", n] as const,
  matrix: (id: string, n: number) => ["project", id, "runs", n, "matrix"] as const,
  findings: (id: string, filters: Record<string, string>) => ["project", id, "findings", filters] as const,
  finding: (id: string, fid: string) => ["project", id, "finding", fid] as const,
  report: (id: string, n: number) => ["project", id, "runs", n, "report"] as const,
  packages: (id: string) => ["project", id, "packages"] as const,
};

const p = (id: string) => ({ params: { path: { project_id: id } } });

export const useProjects = () =>
  useQuery({ queryKey: keys.projects, queryFn: async () => (await api.GET("/projects")).data! });

export const useProject = (id: string) =>
  useQuery({
    queryKey: keys.project(id),
    queryFn: async () => (await api.GET("/projects/{project_id}", p(id))).data!,
  });

export const useVerification = (id: string) =>
  useQuery({
    queryKey: keys.verification(id),
    queryFn: async () => (await api.GET("/projects/{project_id}/verification", p(id))).data!,
  });

export const useContracts = (id: string) =>
  useQuery({
    queryKey: keys.contracts(id),
    queryFn: async () => (await api.GET("/projects/{project_id}/contracts", p(id))).data!,
  });

export const useOperations = (id: string, retired = false) =>
  useQuery({
    queryKey: keys.operations(id, retired),
    queryFn: async () =>
      (
        await api.GET("/projects/{project_id}/operations", {
          params: { path: { project_id: id }, query: retired ? { include_retired: "true" } : {} },
        })
      ).data!,
  });

export const useIdentities = (id: string) =>
  useQuery({
    queryKey: keys.identities(id),
    queryFn: async () => (await api.GET("/projects/{project_id}/identities", p(id))).data!,
  });

export const useResources = (id: string, identity?: string) =>
  useQuery({
    queryKey: keys.resources(id, identity),
    queryFn: async () =>
      (
        await api.GET("/projects/{project_id}/resources", {
          params: { path: { project_id: id }, query: identity ? { identity_id: identity } : {} },
        })
      ).data!,
  });

export const useRuns = (id: string) =>
  useQuery({
    queryKey: keys.runs(id),
    queryFn: async () => (await api.GET("/projects/{project_id}/runs", p(id))).data!,
  });

export const useRun = (id: string, n: number) =>
  useQuery({
    queryKey: keys.run(id, n),
    queryFn: async () =>
      (
        await api.GET("/projects/{project_id}/runs/{number}", {
          params: { path: { project_id: id, number: n } },
        })
      ).data!,
  });
