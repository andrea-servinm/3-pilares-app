import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

async function logout() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  return (
    <div>
      <nav className="navbar navbar-dark bg-dark border-bottom border-secondary px-3">
        <span className="navbar-brand mb-0 h1 fs-6">3 Pilares</span>
        <form action={logout}>
          <button className="btn btn-sm btn-outline-light">Salir</button>
        </form>
      </nav>

      <main className="page-content container-fluid p-3">{children}</main>

      <nav className="bottom-nav bg-dark border-top border-secondary">
        <div className="d-flex">
          <Link
            href="/hoy"
            className="btn btn-dark flex-fill rounded-0 py-2 text-light"
          >
            Hoy
          </Link>
          <Link
            href="/salud"
            className="btn btn-dark flex-fill rounded-0 py-2 text-light"
          >
            Salud
          </Link>
          <Link
            href="/actividad"
            className="btn btn-dark flex-fill rounded-0 py-2 text-light"
          >
            Actividad
          </Link>
          <Link
            href="/finanzas"
            className="btn btn-dark flex-fill rounded-0 py-2 text-light"
          >
            Finanzas
          </Link>
        </div>
      </nav>
    </div>
  );
}
