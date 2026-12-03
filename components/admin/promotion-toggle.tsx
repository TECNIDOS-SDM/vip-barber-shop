"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

type PromotionLoadState = "loading" | "unavailable" | "ready";

export function PromotionToggle() {
  const [loadState, setLoadState] = useState<PromotionLoadState>("loading");
  const [enabled, setEnabled] = useState(false);
  const [saving, setSaving] = useState(false);
  const requestInFlight = useRef(false);
  const retryNeeded = useRef(true);

  useEffect(() => {
    let active = true;
    let controller: AbortController | null = null;

    async function loadPromotion() {
      if (!active || requestInFlight.current) return;

      requestInFlight.current = true;
      setLoadState("loading");
      const requestController = new AbortController();
      controller = requestController;

      try {
        const response = await fetch("/api/admin/promotion", {
          cache: "no-store",
          signal: requestController.signal
        });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload.error ?? "No fue posible leer la promoción.");
        if (typeof payload.enabled !== "boolean") {
          throw new Error("La respuesta de promoción no es válida.");
        }

        if (active) {
          setEnabled(payload.enabled);
          setLoadState("ready");
          retryNeeded.current = false;
        }
      } catch (error) {
        if (active && !(error instanceof DOMException && error.name === "AbortError")) {
          setLoadState("unavailable");
          retryNeeded.current = true;
        }
      } finally {
        if (controller === requestController) {
          controller = null;
          requestInFlight.current = false;
        }
      }
    }

    function retryPromotionLoad() {
      if (retryNeeded.current && navigator.onLine) void loadPromotion();
    }

    function retryWhenVisible() {
      if (document.visibilityState === "visible") retryPromotionLoad();
    }

    void loadPromotion();
    window.addEventListener("online", retryPromotionLoad);
    document.addEventListener("visibilitychange", retryWhenVisible);

    return () => {
      active = false;
      controller?.abort();
      requestInFlight.current = false;
      window.removeEventListener("online", retryPromotionLoad);
      document.removeEventListener("visibilitychange", retryWhenVisible);
    };
  }, []);

  async function togglePromotion() {
    if (loadState !== "ready" || saving) return;

    setSaving(true);
    try {
      const response = await fetch("/api/admin/promotion", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !enabled })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "No fue posible guardar la promoción.");
      if (typeof payload.enabled !== "boolean") {
        throw new Error("La respuesta de promoción no es válida.");
      }

      setEnabled(payload.enabled);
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
      aria-checked={loadState === "ready" && enabled}
      aria-busy={saving || loadState === "loading"}
      disabled={saving || loadState !== "ready"}
      onClick={() => void togglePromotion()}
      className="inline-flex min-h-11 items-center gap-3 rounded-2xl border border-white/10 px-4 py-3 text-sm font-semibold text-sand/80 transition hover:border-accent/40 hover:text-accent disabled:cursor-wait disabled:opacity-60"
    >
      <span>Promoción miércoles 2x1</span>
      <span className={`inline-grid ${enabled ? "text-emerald-400" : "text-sand/50"}`}>
        <span className="invisible col-start-1 row-start-1" aria-hidden="true">No disponible</span>
        <span className="col-start-1 row-start-1 text-center" aria-live="polite">
          {loadState === "loading" ? (
            <>
              <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-current border-r-transparent align-middle" aria-hidden="true" />
              <span className="sr-only">Cargando promoción</span>
            </>
          ) : loadState === "unavailable" ? "No disponible" : enabled ? "Activa" : "Inactiva"}
        </span>
      </span>
    </button>
  );
}
