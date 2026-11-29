// Preferencia de tema: una cookie no sensible (no es un dato de sesión).

export const THEME_COOKIE = "kotaro_theme";
export type Theme = "system" | "light" | "dark";

export function parseTheme(v: string | undefined): Theme {
  return v === "light" || v === "dark" ? v : "system";
}
