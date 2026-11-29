import Link from "@/components/ui/link";
import { PublicShell } from "@/components/layout/public-shell";

export const metadata = { title: "Cuenta borrada" };

export default function Page() {
  return (
    <PublicShell title="Cuenta borrada">
      <p className="max-w-prose">
        Borramos tu cuenta y todos sus proyectos. Si alguna vez vuelves, puedes{" "}
        <Link href="/registro">crear una cuenta nueva</Link>.
      </p>
    </PublicShell>
  );
}
