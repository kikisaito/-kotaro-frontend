"use client";

import { useState } from "react";
import { THEME_COOKIE, type Theme } from "@/lib/theme";

const OPTIONS: { value: Theme; label: string }[] = [
  { value: "system", label: "Como el sistema" },
  { value: "light", label: "Claro" },
  { value: "dark", label: "Oscuro" },
];

export function ThemeToggle({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial);
  return (
    <label className="flex items-center gap-2 text-sm">
      <span>Tema</span>
      <select
        value={theme}
        onChange={(e) => {
          const t = e.target.value as Theme;
          setTheme(t);
          const root = document.documentElement;
          if (t === "system") delete root.dataset.theme;
          else root.dataset.theme = t;
          // Preferencia visual, no sensible: un año, solo para este sitio.
          document.cookie = `${THEME_COOKIE}=${t}; Path=/; Max-Age=31536000; SameSite=Strict; Secure`;
        }}
        className="border-line-strong bg-surface h-8 rounded-[var(--radius-control)] border px-2"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
