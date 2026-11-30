import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function monthStartISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

function riskBadge(risk: string | null) {
  if (!risk) return null;
  const cls =
    risk === "bajo"
      ? "text-bg-success"
      : risk === "moderado"
      ? "text-bg-warning"
      : "text-bg-danger";
  return <span className={`badge ${cls} ms-1`}>{risk}</span>;
}

export default async function HoyPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const userId = user!.id;
  const today = todayISO();

  // Perfil requerido (sexo + fecha de nacimiento) para los calculos de riesgo
  const { data: profile } = await supabase
    .from("profiles")
    .select("user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (!profile) {
    return (
      <div className="alert alert-info">
        Falta completar tu perfil (sexo y fecha de nacimiento).{" "}
        <Link href="/perfil" className="alert-link">
          Completar ahora
        </Link>
      </div>
    );
  }

  // ===== SALUD =====
  const { data: lastMeasurement } = await supabase
    .from("health_measurements_view")
    .select("*")
    .eq("user_id", userId)
    .order("measured_on", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: waterGoal } = await supabase
    .from("water_goals")
    .select("target_ml")
    .eq("user_id", userId)
    .maybeSingle();

  const startOfDay = `${today}T00:00:00.000Z`;
  const endOfDay = `${today}T23:59:59.999Z`;
  const { data: waterToday } = await supabase
    .from("water_logs")
    .select("amount_ml")
    .eq("user_id", userId)
    .gte("logged_at", startOfDay)
    .lte("logged_at", endOfDay);
  const waterConsumed = (waterToday ?? []).reduce(
    (sum, r) => sum + r.amount_ml,
    0
  );

  const { data: activeMeds } = await supabase
    .from("medications")
    .select("id, name, schedule_time")
    .eq("user_id", userId)
    .lte("start_date", today)
    .gte("end_date", today);

  const medIds = (activeMeds ?? []).map((m) => m.id);
  const { data: medLogsToday } = medIds.length
    ? await supabase
        .from("medication_logs")
        .select("medication_id, taken")
        .eq("user_id", userId)
        .eq("log_date", today)
        .in("medication_id", medIds)
    : { data: [] as { medication_id: number; taken: boolean }[] };

  const takenIds = new Set(
    (medLogsToday ?? []).filter((l) => l.taken).map((l) => l.medication_id)
  );
  const medsPendientes = (activeMeds ?? []).filter((m) => !takenIds.has(m.id));

  // ===== ACTIVIDAD =====
  const { data: todayStatus } = await supabase
    .from("day_status_view")
    .select("*")
    .eq("user_id", userId)
    .eq("day", today)
    .maybeSingle();

  let routineName: string | null = null;
  const routineId =
    todayStatus?.logged_routine_id ?? todayStatus?.assigned_routine_id;
  if (routineId) {
    const { data: r } = await supabase
      .from("routines")
      .select("name")
      .eq("id", routineId)
      .maybeSingle();
    routineName = r?.name ?? null;
  }

  const { data: recentDays } = await supabase
    .from("day_status_view")
    .select("day, status")
    .eq("user_id", userId)
    .lte("day", today)
    .order("day", { ascending: false })
    .limit(90);

  let streak = 0;
  if (recentDays && recentDays.length > 0) {
    let cursor = new Date(today + "T00:00:00Z");
    const byDay = new Map(recentDays.map((d) => [d.day, d.status]));
    // eslint-disable-next-line no-constant-condition
    while (true) {
      const key = cursor.toISOString().slice(0, 10);
      const status = byDay.get(key);
      if (status === "hecho" || status === "descanso") {
        if (status === "hecho") streak += 1;
        cursor.setUTCDate(cursor.getUTCDate() - 1);
      } else {
        break;
      }
    }
  }

  // ===== FINANZAS =====
  const { data: balances } = await supabase
    .from("account_balances_view")
    .select("balance")
    .eq("user_id", userId);
  const saldoTotal = (balances ?? []).reduce((s, b) => s + Number(b.balance), 0);

  const { data: savingsAccounts } = await supabase
    .from("accounts")
    .select("id")
    .eq("user_id", userId)
    .eq("type", "ahorro");
  const savingsIds = (savingsAccounts ?? []).map((a) => a.id);

  let ahorroAcumulado = 0;
  if (savingsIds.length) {
    const { data: savingsTransfers } = await supabase
      .from("transfers")
      .select("amount")
      .eq("user_id", userId)
      .in("to_account_id", savingsIds)
      .gte("transferred_on", monthStartISO());
    ahorroAcumulado = (savingsTransfers ?? []).reduce(
      (s, t) => s + Number(t.amount),
      0
    );
  }

  const { data: pendingFixed } = await supabase
    .from("expenses")
    .select("name, amount")
    .eq("user_id", userId)
    .eq("kind", "fijo")
    .eq("paid", false)
    .gte("month", monthStartISO());

  return (
    <div className="vstack gap-3">
      <h1 className="h5">Hoy</h1>

      {/* SALUD */}
      <div className="card">
        <div className="card-body">
          <h2 className="h6 text-uppercase text-secondary">Salud</h2>
          {lastMeasurement ? (
            <p className="mb-1">
              Peso: <strong>{lastMeasurement.peso_kg} kg</strong> · IMC{" "}
              {lastMeasurement.imc}
              {riskBadge(lastMeasurement.imc_riesgo)} · ICC{" "}
              {lastMeasurement.icc}
              {riskBadge(lastMeasurement.icc_riesgo)} · ICA{" "}
              {lastMeasurement.ica}
              {riskBadge(lastMeasurement.ica_riesgo)}
            </p>
          ) : (
            <p className="mb-1 text-secondary">Sin medidas cargadas.</p>
          )}
          <p className="mb-1">
            Agua: {waterConsumed} / {waterGoal?.target_ml ?? "—"} ml
          </p>
          <p className="mb-0">
            Medicamentos pendientes:{" "}
            {medsPendientes.length === 0 ? (
              <span className="text-success">ninguno</span>
            ) : (
              medsPendientes.map((m) => m.name).join(", ")
            )}
          </p>
        </div>
      </div>

      {/* ACTIVIDAD */}
      <div className="card">
        <div className="card-body">
          <h2 className="h6 text-uppercase text-secondary">
            Actividad física
          </h2>
          <p className="mb-1">
            Estado hoy:{" "}
            <strong>{todayStatus?.status ?? "nada"}</strong>
          </p>
          <p className="mb-1">
            Racha actual: <strong>{streak} día(s)</strong>
          </p>
          <p className="mb-0">
            Rutina asignada hoy: {routineName ?? "—"}
          </p>
        </div>
      </div>

      {/* FINANZAS */}
      <div className="card">
        <div className="card-body">
          <h2 className="h6 text-uppercase text-secondary">Finanzas</h2>
          <p className="mb-1">
            Saldo total cuentas: <strong>{saldoTotal.toFixed(2)}</strong>
          </p>
          <p className="mb-1">
            Ahorro acumulado (mes): <strong>{ahorroAcumulado.toFixed(2)}</strong>
          </p>
          <p className="mb-0">
            Pagos fijos pendientes:{" "}
            {(pendingFixed ?? []).length === 0
              ? "ninguno"
              : pendingFixed!.map((p) => `${p.name} (${p.amount})`).join(", ")}
          </p>
        </div>
      </div>
    </div>
  );
}
