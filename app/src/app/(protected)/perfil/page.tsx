import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function saveProfile(formData: FormData) {
  "use server";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  await supabase.from("profiles").upsert({
    user_id: user!.id,
    sexo: String(formData.get("sexo")),
    fecha_nacimiento: String(formData.get("fecha_nacimiento")),
  });

  redirect("/hoy");
}

export default async function PerfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", user!.id)
    .maybeSingle();

  return (
    <div className="card" style={{ maxWidth: 420 }}>
      <div className="card-body">
        <h1 className="h5 mb-3">Perfil</h1>
        <form action={saveProfile} className="vstack gap-2">
          <label className="form-label mb-0">Sexo</label>
          <select
            name="sexo"
            className="form-select"
            defaultValue={profile?.sexo ?? ""}
            required
          >
            <option value="" disabled>
              Elegir...
            </option>
            <option value="H">H</option>
            <option value="M">M</option>
          </select>

          <label className="form-label mb-0 mt-2">Fecha de nacimiento</label>
          <input
            type="date"
            name="fecha_nacimiento"
            className="form-control"
            defaultValue={profile?.fecha_nacimiento ?? ""}
            required
          />

          <button className="btn btn-primary mt-3">Guardar</button>
        </form>
      </div>
    </div>
  );
}
