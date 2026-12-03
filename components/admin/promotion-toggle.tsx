"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

export function PromotionToggle() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;

    void fetch("/api/admin/promotion", { cache: "no-store" })
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "No fue posible leer la promoción.");
        return payload.enabled === true;
      })
      .then((value) => {
        if (active) setEnabled(value);
      })
      .catch(() => {
        if (active) setEnabled(null);
      });

    return () => {
      active = false;
    };
  }, []);

  async function togglePromotion() {
    if (enabled === null || saving) return;

    setSaving(true);
    try {
      const response = await fetch("/api/admin/promotion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !enabled })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "No fue posible guardar la promoción.");

      setEnabled(payload.enabled === true);
      toast.success(payload.enabled ? "Promoción activada." : "Promoción desactivada.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "No fue posible guardar la promoción.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <button
      type="button"
      role="switch"
      aria-label="Promoción miércoles 2x1"
      aria-checked={enabled === true}
      aria-busy={saving || enabled === null}
      disabled={saving || enabled === null}
      onClick={() => void togglePromotion()}
      className="inline-flex min-h-11 items-center gap-3 rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-sand/80 transition hover:border-accent/40 hover:text-accent disabled:cursor-wait disabled:opacity-60"
    >
      <span>Promoción miércoles 2x1</span>
      <span className={enabled ? "text-emerald-400" : "text-sand/50"}>
        {enabled === null ? "No disponible" : enabled ? "Activa" : "Inactiva"}
      </span>
    </button>
  );
}
