import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function getPublicPromotionEnabled() {
  const supabase = getSupabaseAdminClient();
  if (!supabase) return false;

  const { data, error } = await (supabase as any)
    .from("configuracion_promocion_publica")
    .select("miercoles_2x1_activa")
    .eq("id", 1)
    .maybeSingle();

  return !error && data?.miercoles_2x1_activa === true;
}
