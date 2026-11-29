import { redirect } from "next/navigation";
import { currentSession } from "@/server/auth";

// La raíz lleva a donde corresponde: los proyectos con sesión, el login sin ella.
export default async function Home() {
  redirect((await currentSession()) ? "/proyectos" : "/entrar");
}
