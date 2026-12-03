import { NextResponse } from "next/server";
import { requireAdministrator } from "@/lib/admin-labor-access";

export async function GET(request: Request) {
  const access = await requireAdministrator(request);
  if ("error" in access) return access.error;

  const { data, error } = await access.supabase
    .from("configuracion_promocion_publica")
    .select("miercoles_2x1_activa")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "No fue posible leer el estado de la promoción." }, { status: 503 });
  }

  return NextResponse.json(
    { enabled: data.miercoles_2x1_activa === true },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}

export async function PATCH(request: Request) {
  const access = await requireAdministrator(request);
  if ("error" in access) return access.error;

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud invalida." }, { status: 400 });
  }

  if (
    !payload ||
    typeof payload !== "object" ||
    !("enabled" in payload) ||
    typeof payload.enabled !== "boolean"
  ) {
    return NextResponse.json({ error: "El estado debe ser booleano." }, { status: 400 });
  }

  const { data, error } = await access.supabase
    .from("configuracion_promocion_publica")
    .update({ miercoles_2x1_activa: payload.enabled })
    .eq("id", 1)
    .select("miercoles_2x1_activa")
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: "No fue posible guardar el estado de la promoción." }, { status: 503 });
  }

  return NextResponse.json(
    { enabled: data.miercoles_2x1_activa === true },
    { headers: { "Cache-Control": "no-store, max-age=0" } }
  );
}
