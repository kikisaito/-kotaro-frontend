import { NavLink } from "@/components/layout/nav-link";
import { requireAdmin } from "@/server/guards";
import { AdminGate } from "./gate";

// Administración (fase 10). Un analista que escribe /admin recibe «No encontrado».
// El admin no ve proyectos ajenos: solo métricas anónimas y la bitácora.
export default async function Layout({ children }: LayoutProps<"/admin">) {
  const s = await requireAdmin();
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Administración" className="border-line flex gap-1 border-b pb-3">
        <NavLink href="/admin" exact>
          Estadísticas
        </NavLink>
        <NavLink href="/admin/bitacora">Bitácora</NavLink>
      </nav>
      <AdminGate mfaEnabled={s.user.mfa_enabled === true} mfaSession={s.mfaSession}>
        {children}
      </AdminGate>
    </div>
  );
}
