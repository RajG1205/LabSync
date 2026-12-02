import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ServiceUnavailableError, serverRuntimeMode } from "@/lib/runtime-config";

function isMockMode(): boolean {
  const mode = serverRuntimeMode();
  if (mode.kind === "unavailable") throw new ServiceUnavailableError(undefined, mode.reason);
  return mode.kind === "mock";
}

export const getPublicCatalog = createServerFn({ method: "GET" }).handler(async () => {
  if (isMockMode()) {
    const { MOCK_EQUIPMENT, institutionFor } = await import("@/lib/mock/seed-data");
    return MOCK_EQUIPMENT.map((e) => ({
      id: e.id,
      institution_id: e.institution_id,
      name: e.name,
      category: e.category,
      manufacturer: e.manufacturer,
      model: e.model,
      description: e.description,
      capabilities: e.capabilities,
      specs: JSON.parse(JSON.stringify(e.specs)) as Record<
        string,
        string | number | boolean | null
      >,
      resolution: e.resolution,
      status: e.status,
      institutions: institutionFor(e.id),
    })).sort((a, b) => a.name.localeCompare(b.name));
  }
  const { getServerSupabaseClient } = await import("@/integrations/supabase/server");
  const supabase = getServerSupabaseClient();
  const { data: rows, error } = await supabase
    .from("equipment")
    .select(
      "id, institution_id, name, category, manufacturer, model, description, capabilities, specs, resolution, status, institutions(id, name, short_name, city, state, kind, lat, lng)",
    )
    .order("name");
  if (error) throw error;
  return rows ?? [];
});

export const getPublicBusySlots = createServerFn({ method: "GET" })
  .validator((data) => z.object({ equipmentId: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    if (isMockMode()) {
      const { MOCK_MAINTENANCE_WINDOWS } = await import("@/lib/mock/seed-data");
      return MOCK_MAINTENANCE_WINDOWS.filter((m) => m.equipment_id === data.equipmentId).map(
        (m) => ({ starts_at: m.starts_at, ends_at: m.ends_at, kind: "maintenance" }),
      );
    }
    const { getServerSupabaseClient } = await import("@/integrations/supabase/server");
    const supabase = getServerSupabaseClient();
    const { data: rows, error } = await supabase.rpc("get_busy_slots", {
      _equipment_id: data.equipmentId,
    });
    if (error) throw error;
    return (rows ?? []).map((s) => ({
      starts_at: s.starts_at,
      ends_at: s.ends_at,
      kind: s.kind,
    }));
  });
