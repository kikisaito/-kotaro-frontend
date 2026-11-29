import type { components } from "@/contract/schema.gen";

// Atajos a los esquemas del contrato (generados: nunca a mano).
type S = components["schemas"];

export type Project = S["Project"];
export type Verification = S["VerificationInstructions"];
export type ContractImport = S["ContractImport"];
export type ContractVersion = S["ContractVersion"];
export type ContractVersionDetail = S["ContractVersionDetail"];
export type Operation = S["Operation"];
export type OperationList = S["OperationList"];
export type Identity = S["Identity"];
export type Resource = S["Resource"];
export type Discovery = S["Discovery"];
export type Run = S["Run"];
export type RunDetail = S["RunDetail"];
export type RunList = S["RunList"];
export type Finding = S["Finding"];
export type FindingDetail = S["FindingDetail"];
export type FindingList = S["FindingList"];
export type Matrix = S["Matrix"];
export type Report = S["Report"];
export type PackageList = S["PackageList"];
export type AdminStats = S["AdminStats"];
export type AuditLog = S["AuditLog"];

export const POLICIES = ["public", "authenticated", "owner_only", "owner_or_admin", "admin_only"] as const;
export type Policy = (typeof POLICIES)[number];
