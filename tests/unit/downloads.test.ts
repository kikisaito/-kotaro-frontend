import { describe, expect, it } from "vitest";
import { estimate } from "@/app/(app)/proyectos/[id]/ejecuciones/nueva/new-run";
import { filenameFrom, sha256Hex } from "@/lib/download";
import { isTerminal } from "@/lib/run-live";

describe("nombre de archivo de una descarga", () => {
  it("toma el de Content-Disposition", () => {
    expect(filenameFrom('attachment; filename="reporte-3.xlsx"', "x")).toBe("reporte-3.xlsx");
    expect(filenameFrom("attachment; filename*=UTF-8''paquete%20v1.zip", "x")).toBe("paquete v1.zip");
  });

  it("sanea rutas y caracteres peligrosos", () => {
    expect(filenameFrom('attachment; filename="../../etc/passwd"', "x")).toBe("_etc_passwd");
    expect(filenameFrom('attachment; filename="a\\b:c*d?.zip"', "x")).toBe("a_b_c_d_.zip");
    expect(filenameFrom(null, "respaldo.zip")).toBe("respaldo.zip");
    expect(filenameFrom('attachment; filename="..."', "respaldo.zip")).toBe("respaldo.zip");
  });

  it("sha256 de un blob", async () => {
    expect(await sha256Hex(new Blob(["abc"]))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
});

describe("ejecuciones", () => {
  it("duración estimada: lo que tarde menos entre peticiones/ritmo y el máximo de minutos", () => {
    expect(estimate(5, 1000, 15)).toBe(200);
    expect(estimate(0.5, 5000, 30)).toBe(1800);
  });

  it("estados terminales", () => {
    for (const s of ["completed", "cancelled", "failed"]) expect(isTerminal(s)).toBe(true);
    for (const s of ["queued", "running", undefined, "nuevo"]) expect(isTerminal(s)).toBe(false);
  });
});
