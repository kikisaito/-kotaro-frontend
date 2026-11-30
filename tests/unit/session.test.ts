import { describe, expect, it } from "vitest";
import { readCookie, signSessionId, verifySessionCookie } from "@/server/session/cookie";
import { MemorySessionStore, newSessionId, type Session } from "@/server/session/store";

const SECRET = "x".repeat(48);

function session(id: string, at: number): Session {
  return {
    id,
    createdAt: at,
    lastSeenAt: at,
    accessToken: "a",
    accessExpiresAt: at + 900_000,
    refreshToken: "r",
    user: { id: "u", username: "ana", role: "analyst", mfa_enabled: false },
    mfaSession: false,
    csrf: "c",
  };
}

describe("cookie firmada", () => {
  it("verifica la propia y rechaza cualquier alteración", () => {
    const id = newSessionId();
    const value = signSessionId(id, SECRET);
    expect(verifySessionCookie(value, SECRET)).toBe(id);
    expect(verifySessionCookie(value, "y".repeat(48))).toBeUndefined();
    expect(verifySessionCookie(value.replace(/.$/, value.endsWith("A") ? "B" : "A"), SECRET)).toBeUndefined();
    expect(verifySessionCookie(`otro${value}`, SECRET)).toBeUndefined();
    for (const v of [undefined, "", ".", "sin-firma", "a".repeat(300)])
      expect(verifySessionCookie(v, SECRET)).toBeUndefined();
  });

  it("el id tiene 256 bits y no se repite", () => {
    const ids = new Set(Array.from({ length: 1000 }, newSessionId));
    expect(ids.size).toBe(1000);
    for (const id of ids) expect(Buffer.from(id, "base64url")).toHaveLength(32);
  });

  it("lee la cookie entre otras", () => {
    expect(readCookie("a=1; __Host-kotaro_sid=xyz; b=2", "__Host-kotaro_sid")).toBe("xyz");
    expect(readCookie("x__Host-kotaro_sid=no", "__Host-kotaro_sid")).toBeUndefined();
  });
});

describe("almacén en memoria", () => {
  it("caduca por inactividad y por tiempo absoluto", async () => {
    let now = 0;
    const store = new MemorySessionStore({ idleMs: 1000, absoluteMs: 5000 }, () => now);
    await store.set(session("a", 0));
    now = 900;
    expect(await store.get("a")).toBeDefined(); // renueva la inactividad
    now = 1800;
    expect(await store.get("a")).toBeDefined();
    now = 3000;
    expect(await store.get("a")).toBeUndefined(); // 1200 ms sin uso

    await store.set(session("b", 3000));
    for (now = 3500; now <= 8000; now += 500) await store.get("b");
    expect(await store.get("b")).toBeUndefined(); // > 5 s desde que se creó
  });

  it("withLock serializa por id y no bloquea otros ids", async () => {
    const store = new MemorySessionStore({ idleMs: 1e9, absoluteMs: 1e9 });
    const order: string[] = [];
    const slow = (tag: string, ms: number) => async () => {
      order.push(`${tag}+`);
      await new Promise((r) => setTimeout(r, ms));
      order.push(`${tag}-`);
    };
    await Promise.all([
      store.withLock("x", slow("a", 30)),
      store.withLock("x", slow("b", 1)),
      store.withLock("y", slow("c", 1)),
    ]);
    expect(order.indexOf("a-")).toBeLessThan(order.indexOf("b+"));
    expect(order.indexOf("c-")).toBeLessThan(order.indexOf("a-"));
  });

  it("un error dentro del candado no lo deja tomado", async () => {
    const store = new MemorySessionStore({ idleMs: 1e9, absoluteMs: 1e9 });
    await expect(store.withLock("x", async () => Promise.reject(new Error("falla")))).rejects.toThrow(
      "falla",
    );
    await expect(store.withLock("x", async () => 42)).resolves.toBe(42);
  });
});
