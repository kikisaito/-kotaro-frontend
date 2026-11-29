import { AppShell } from "@/components/layout/app-shell";
import { requireMember } from "@/server/guards";

// Todo lo que está aquí exige sesión y los términos vigentes aceptados.
export default async function Layout({ children }: LayoutProps<"/">) {
  const s = await requireMember();
  return <AppShell isAdmin={s.user.role === "admin"}>{children}</AppShell>;
}
