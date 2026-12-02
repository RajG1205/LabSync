// In-memory data store for mock/demo mode, optionally persisted to
// localStorage in the browser so bookings and the signed-in session survive
// a page refresh. On the server (SSR) this simply lives for the lifetime of
// the process — fine for a demo backend, since server-side code never
// creates bookings (only the public, read-only catalog is served from here).
import {
  MOCK_EQUIPMENT,
  MOCK_INSTITUTIONS,
  MOCK_MAINTENANCE_WINDOWS,
  type MockMaintenanceWindow,
} from "@/lib/mock/seed-data";
import type { EquipmentRow, InstitutionRow, TierId } from "@/lib/labsync";
import { rateFor } from "@/lib/labsync";

export type MockAppRole = "admin" | "lab_manager" | "member";

export type MockUser = {
  id: string;
  email: string;
  password: string;
  full_name: string;
  role: MockAppRole;
  created_at: string;
};

export type MockBooking = {
  id: string;
  booking_code: string;
  equipment_id: string;
  user_id: string;
  starts_at: string;
  ends_at: string;
  status: "pending" | "approved" | "rejected" | "completed" | "cancelled";
  purpose: string;
  sample_details: string | null;
  sample_status: "submitted" | "received" | "in_progress" | "analysis" | "report_ready";
  requester_tier: TierId;
  price: number;
  created_at: string;
};

type MockState = {
  equipment: EquipmentRow[];
  institutions: InstitutionRow[];
  maintenanceWindows: MockMaintenanceWindow[];
  bookings: MockBooking[];
  users: MockUser[];
  sessionUserId: string | null;
};

const STORAGE_KEY = "labsync_mock_db_v1";

function seedUsers(): MockUser[] {
  const now = new Date().toISOString();
  return [
    {
      id: "44444444-4444-4444-4444-444444444401",
      email: "admin@labsync.dev",
      password: "password123",
      full_name: "Priya Sharma",
      role: "admin",
      created_at: now,
    },
    {
      id: "44444444-4444-4444-4444-444444444402",
      email: "customer@labsync.dev",
      password: "password123",
      full_name: "Arjun Rao",
      role: "member",
      created_at: now,
    },
    {
      id: "44444444-4444-4444-4444-444444444403",
      email: "faculty@labsync.dev",
      password: "password123",
      full_name: "Dr. Meera Nair",
      role: "lab_manager",
      created_at: now,
    },
  ];
}

function seedBookings(): MockBooking[] {
  const now = Date.now();
  const dayMs = 86_400_000;
  const adminId = "44444444-4444-4444-4444-444444444401";
  const memberId = "44444444-4444-4444-4444-444444444402";

  const ftirEq = MOCK_EQUIPMENT.find((e) => e.category === "FTIR") ?? MOCK_EQUIPMENT[4]!;
  const hplcEq = MOCK_EQUIPMENT.find((e) => e.category === "HPLC") ?? MOCK_EQUIPMENT[5]!;
  const xrdEq = MOCK_EQUIPMENT.find((e) => e.category === "XRD") ?? MOCK_EQUIPMENT[3]!;

  return [
    {
      id: "55555555-5555-5555-5555-555555555501",
      booking_code: "LS-FTIR2026A",
      equipment_id: ftirEq.id,
      user_id: memberId,
      starts_at: new Date(now + 3 * dayMs).toISOString(),
      ends_at: new Date(now + 3 * dayMs + 2 * 3600_000).toISOString(),
      status: "pending",
      purpose: "Functional group identification in polymer thin film samples",
      sample_details: "Polymer film samples mounted on ATR crystal",
      sample_status: "submitted",
      requester_tier: "student",
      price: rateFor(ftirEq, "student") * 2,
      created_at: new Date(now - 3600_000 * 2).toISOString(),
    },
    {
      id: "55555555-5555-5555-5555-555555555502",
      booking_code: "LS-HPLC2026B",
      equipment_id: hplcEq.id,
      user_id: memberId,
      starts_at: new Date(now + 4 * dayMs).toISOString(),
      ends_at: new Date(now + 4 * dayMs + 3 * 3600_000).toISOString(),
      status: "approved",
      purpose: "Purity analysis and quantification of organic compounds",
      sample_details: "Dissolved organic compound in HPLC-grade methanol",
      sample_status: "received",
      requester_tier: "researcher",
      price: rateFor(hplcEq, "researcher") * 3,
      created_at: new Date(now - dayMs).toISOString(),
    },
    {
      id: "55555555-5555-5555-5555-555555555503",
      booking_code: "LS-XRD2026C",
      equipment_id: xrdEq.id,
      user_id: adminId,
      starts_at: new Date(now - dayMs).toISOString(),
      ends_at: new Date(now - dayMs + 3600_000).toISOString(),
      status: "completed",
      purpose:
        "X-Ray diffraction phase identification and crystallite sizing of perovskite powders",
      sample_details: "Finely ground perovskite powder sample",
      sample_status: "report_ready",
      requester_tier: "industry",
      price: rateFor(xrdEq, "industry") * 1,
      created_at: new Date(now - 2 * dayMs).toISOString(),
    },
  ];
}

function freshState(): MockState {
  return {
    equipment: MOCK_EQUIPMENT.map((e) => ({ ...e })),
    institutions: MOCK_INSTITUTIONS.map((i) => ({ ...i })),
    maintenanceWindows: MOCK_MAINTENANCE_WINDOWS.map((m) => ({ ...m })),
    bookings: seedBookings(),
    users: seedUsers(),
    sessionUserId: null,
  };
}

function loadState(): MockState {
  if (typeof window === "undefined" || !window.localStorage) return freshState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return freshState();
    const parsed = JSON.parse(raw) as Partial<MockState>;
    const fresh = freshState();
    return {
      equipment: parsed.equipment ?? fresh.equipment,
      institutions: parsed.institutions ?? fresh.institutions,
      maintenanceWindows: parsed.maintenanceWindows ?? fresh.maintenanceWindows,
      bookings: parsed.bookings ?? fresh.bookings,
      users: parsed.users && parsed.users.length > 0 ? parsed.users : fresh.users,
      sessionUserId: parsed.sessionUserId ?? null,
    };
  } catch {
    return freshState();
  }
}

let state: MockState = loadState();

export function saveState(): void {
  if (typeof window === "undefined" || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or unavailable (private browsing) — demo still works,
    // it just won't persist across reloads.
  }
}

export function getState(): MockState {
  return state;
}

export function resetState(): void {
  state = freshState();
  saveState();
}

export function genId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `mock-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function genBookingCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return `LS-${code}`;
}

export function institutionFor(institutionId: string): InstitutionRow | null {
  return state.institutions.find((i) => i.id === institutionId) ?? null;
}

export function equipmentWithInstitution(eq: EquipmentRow) {
  return { ...eq, institutions: institutionFor(eq.institution_id) };
}

/** Busy slots (pending/reserved bookings + maintenance windows) for an equipment id — mirrors the get_busy_slots() SQL function. */
export function busySlotsFor(equipmentId: string) {
  const bookingSlots = state.bookings
    .filter(
      (b) => b.equipment_id === equipmentId && (b.status === "pending" || b.status === "approved"),
    )
    .map((b) => ({
      starts_at: b.starts_at,
      ends_at: b.ends_at,
      kind: b.status === "approved" ? "reserved" : "pending",
    }));
  const maintenanceSlots = state.maintenanceWindows
    .filter((m) => m.equipment_id === equipmentId)
    .map((m) => ({ starts_at: m.starts_at, ends_at: m.ends_at, kind: "maintenance" }));
  return [...bookingSlots, ...maintenanceSlots];
}

/** Mirrors the validate_booking() trigger: reject overlapping pending/approved bookings and maintenance windows. */
export function hasConflict(equipmentId: string, startsAt: string, endsAt: string): boolean {
  const start = new Date(startsAt).getTime();
  const end = new Date(endsAt).getTime();
  return busySlotsFor(equipmentId).some((slot) => {
    const slotStart = new Date(slot.starts_at).getTime();
    const slotEnd = new Date(slot.ends_at).getTime();
    return slotStart < end && slotEnd > start;
  });
}

export function priceFor(
  equipment: EquipmentRow,
  tier: TierId,
  startsAt: string,
  endsAt: string,
): number {
  const hours = Math.max(
    1,
    Math.round((new Date(endsAt).getTime() - new Date(startsAt).getTime()) / 3_600_000),
  );
  return rateFor(equipment, tier) * hours;
}
