"use client";

import { useRouter } from "next/navigation";
import { useSession } from "@/components/session";
import { Menu, MenuItem, MenuSeparator } from "@/components/ui/menu";

export function AccountMenu() {
  const { user, signOut } = useSession();
  const router = useRouter();
  if (!user) return null;
  return (
    <Menu
      label={`Cuenta de ${user.username}`}
      trigger={
        <button
          type="button"
          className="border-line-strong hover:bg-surface-2 inline-flex h-9 items-center gap-2 rounded-[var(--radius-control)] border px-3 font-semibold"
        >
          <span className="max-w-40 truncate">{user.username}</span>
          <span aria-hidden="true">▾</span>
        </button>
      }
    >
      <MenuItem onSelect={() => router.push("/cuenta")}>Mi cuenta</MenuItem>
      <MenuSeparator />
      <MenuItem onSelect={() => void signOut()}>Salir</MenuItem>
    </Menu>
  );
}
