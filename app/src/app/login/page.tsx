import { login, signup } from "./actions";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; check_email?: string }>;
}) {
  const params = await searchParams;

  return (
    <main className="d-flex align-items-center justify-content-center min-vh-100 p-3">
      <div className="card w-100" style={{ maxWidth: 400 }}>
        <div className="card-body">
          <h1 className="h4 mb-3 text-center">3 Pilares</h1>
          <p className="text-center text-secondary mb-4">
            Salud · Actividad · Finanzas
          </p>

          {params.error && (
            <div className="alert alert-danger py-2">{params.error}</div>
          )}
          {params.check_email && (
            <div className="alert alert-success py-2">
              Revisa tu email para confirmar la cuenta.
            </div>
          )}

          <form className="vstack gap-2">
            <input
              type="email"
              name="email"
              placeholder="Email"
              className="form-control"
              required
            />
            <input
              type="password"
              name="password"
              placeholder="Contraseña"
              className="form-control"
              required
              minLength={6}
            />
            <button formAction={login} className="btn btn-primary mt-2">
              Entrar
            </button>
            <button formAction={signup} className="btn btn-outline-secondary">
              Crear cuenta
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
