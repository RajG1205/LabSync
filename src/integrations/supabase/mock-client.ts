import type { SupabaseSession, SupabaseUser } from "@/hooks/auth-context";
import {
  busySlotsFor,
  equipmentWithInstitution,
  genBookingCode,
  genId,
  getState,
  hasConflict,
  institutionFor,
  priceFor,
  saveState,
  type MockBooking,
  type MockUser,
} from "@/lib/mock/mock-db";
import type { EquipmentRow, TierId } from "@/lib/labsync";

type Session = SupabaseSession;
type User = SupabaseUser;
type AuthListener = (event: string, session: Session | null) => void;

function fakeJwtSegment(payload: Record<string, unknown>): string {
  const json = JSON.stringify(payload);
  const base64 =
    typeof window === "undefined"
      ? Buffer.from(json).toString("base64")
      : window.btoa(unescape(encodeURIComponent(json)));
  return base64.replace(/=+$/, "");
}

function sessionFor(user: MockUser): Session {
  const accessToken = `${fakeJwtSegment({ alg: "mock" })}.${fakeJwtSegment({ sub: user.id, email: user.email })}.mock-signature`;
  const authUser = {
    id: user.id,
    email: user.email,
    app_metadata: { provider: "mock" },
    user_metadata: { full_name: user.full_name },
    aud: "authenticated",
    created_at: user.created_at,
  } as unknown as User;
  return {
    access_token: accessToken,
    refresh_token: "mock-refresh-token",
    expires_in: 3600,
    token_type: "bearer",
    user: authUser,
  } as unknown as Session;
}

class MockAuth {
  private listeners = new Set<AuthListener>();

  private currentUser(): MockUser | null {
    const { users, sessionUserId } = getState();
    return users.find((u) => u.id === sessionUserId) ?? null;
  }

  private setSession(userId: string | null) {
    getState().sessionUserId = userId;
    saveState();
    const user = userId ? this.currentUser() : null;
    const session = user ? sessionFor(user) : null;
    this.listeners.forEach((cb) => cb(session ? "SIGNED_IN" : "SIGNED_OUT", session));
  }

  async getSession() {
    const user = this.currentUser();
    return { data: { session: user ? sessionFor(user) : null }, error: null };
  }

  async getUser() {
    const user = this.currentUser();
    return { data: { user: user ? sessionFor(user).user : null }, error: null };
  }

  onAuthStateChange(callback: AuthListener) {
    this.listeners.add(callback);
    const user = this.currentUser();
    const session = user ? sessionFor(user) : null;
    Promise.resolve().then(() => callback("INITIAL_SESSION", session));
    return { data: { subscription: { unsubscribe: () => this.listeners.delete(callback) } } };
  }

  async signInWithPassword({ email, password }: { email: string; password: string }) {
    const normalized = email.trim().toLowerCase();
    const user = getState().users.find((u) => u.email.toLowerCase() === normalized);
    if (!user || user.password !== password) {
      return {
        data: { session: null, user: null },
        error: { message: "Invalid login credentials" },
      };
    }
    this.setSession(user.id);
    return { data: { session: sessionFor(user), user: sessionFor(user).user }, error: null };
  }

  async signUp({
    email,
    password,
    options,
  }: {
    email: string;
    password: string;
    options?: { data?: { full_name?: string } };
  }) {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) {
      return {
        data: { session: null, user: null },
        error: { message: "Enter a valid email address" },
      };
    }
    if (password.length < 6) {
      return {
        data: { session: null, user: null },
        error: { message: "Password must be at least 6 characters" },
      };
    }
    if (getState().users.some((u) => u.email.toLowerCase() === normalized)) {
      return { data: { session: null, user: null }, error: { message: "User already registered" } };
    }
    const user: MockUser = {
      id: genId(),
      email: normalized,
      password,
      full_name: options?.data?.full_name?.trim() || normalized.split("@")[0] || "New user",
      role: "member",
      created_at: new Date().toISOString(),
    };
    getState().users.push(user);
    saveState();
    this.setSession(user.id);
    return { data: { session: sessionFor(user), user: sessionFor(user).user }, error: null };
  }

  async signInWithOAuth() {
    return {
      data: { provider: "google", url: null },
      error: {
        message: "Google sign-in isn't available in demo mode. Use email and password instead.",
      },
    };
  }

  async signOut() {
    this.setSession(null);
    return { error: null };
  }
}

type BuilderOp =
  | { kind: "select"; single: boolean }
  | { kind: "insert"; payload: Record<string, unknown> }
  | { kind: "update"; payload: Record<string, unknown> }
  | { kind: "delete" };

class MockQueryBuilder<T = unknown> implements PromiseLike<{
  data: T;
  error: { message: string } | null;
}> {
  private op: BuilderOp = { kind: "select", single: false };
  private filters: Record<string, unknown> = {};
  private orderCol: string | null = null;
  private orderAsc = true;
  private limitN: number | null = null;
  private auth: MockAuth;

  constructor(
    private table: string,
    auth: MockAuth,
  ) {
    this.auth = auth;
  }

  select(_columns?: string) {
    if (this.op.kind === "select") this.op = { kind: "select", single: false };
    return this;
  }

  insert(payload: Record<string, unknown>) {
    this.op = { kind: "insert", payload };
    return this;
  }

  update(payload: Record<string, unknown>) {
    this.op = { kind: "update", payload };
    return this;
  }

  delete() {
    this.op = { kind: "delete" };
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters[column] = value;
    return this;
  }

  order(column: string, opts?: { ascending?: boolean }) {
    this.orderCol = column;
    this.orderAsc = opts?.ascending ?? true;
    return this;
  }

  limit(n: number) {
    this.limitN = n;
    return this;
  }

  single() {
    if (this.op.kind === "select") this.op = { kind: "select", single: true };
    return this;
  }

  private async currentSessionUser() {
    const { data } = await this.auth.getSession();
    return data.session?.user ?? null;
  }

  private async currentRole(): Promise<"admin" | "lab_manager" | "member" | null> {
    const user = await this.currentSessionUser();
    if (!user) return null;
    const record = getState().users.find((u) => u.id === user.id);
    return record?.role ?? null;
  }

  private async execute(): Promise<{ data: unknown; error: { message: string } | null }> {
    if (this.table === "equipment") return this.execEquipment();
    if (this.table === "user_roles") return this.execUserRoles();
    if (this.table === "bookings") return this.execBookings();
    if (this.table === "maintenance_windows") return this.execMaintenance();
    return { data: this.op.kind === "select" && this.op.single ? null : [], error: null };
  }

  private async execEquipment() {
    if (this.op.kind === "update") {
      const role = await this.currentRole();
      if (role !== "admin" && role !== "lab_manager") {
        return { data: null, error: { message: "Only lab managers can modify equipment." } };
      }
      const id = this.filters["id"] as string;
      const eq = getState().equipment.find((e) => e.id === id);
      if (!eq) return { data: null, error: { message: "Instrument not found." } };
      const payload = this.op.payload;
      if (typeof payload["status"] === "string") {
        eq.status = payload["status"] as EquipmentRow["status"];
      }
      for (const key of [
        "rate_student",
        "rate_researcher",
        "rate_startup",
        "rate_industry",
      ] as const) {
        if (
          typeof payload[key] === "number" &&
          Number.isFinite(payload[key]) &&
          payload[key] >= 0
        ) {
          eq[key] = payload[key];
        }
      }
      saveState();
      return { data: equipmentWithInstitution(eq), error: null };
    }

    let rows = getState().equipment.map((e) => equipmentWithInstitution(e));
    if (this.filters["id"]) rows = rows.filter((r) => r.id === this.filters["id"]);
    if (this.orderCol === "name") {
      rows = [...rows].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (this.op.kind === "select" && this.op.single) {
      const row = rows[0];
      return row
        ? { data: row, error: null }
        : { data: null, error: { message: "No rows found for that instrument." } };
    }
    return { data: rows, error: null };
  }

  private async execUserRoles() {
    const user = await this.currentSessionUser();
    const userId = this.filters["user_id"] as string | undefined;
    if (!user || user.id !== userId) {
      return { data: [], error: null };
    }
    const record = getState().users.find((u) => u.id === userId);
    const roles = record ? [{ role: record.role }] : [];
    return { data: roles, error: null };
  }

  private async execMaintenance() {
    if (this.op.kind === "insert") {
      const role = await this.currentRole();
      if (role !== "admin" && role !== "lab_manager") {
        return { data: null, error: { message: "Only lab managers can schedule maintenance." } };
      }
      const payload = this.op.payload;
      const equipmentId = payload["equipment_id"] as string;
      const startsAt = payload["starts_at"] as string;
      const endsAt = payload["ends_at"] as string;
      if (!equipmentId || new Date(endsAt).getTime() <= new Date(startsAt).getTime()) {
        return { data: null, error: { message: "End time must be after start time." } };
      }
      const win = {
        id: genId(),
        equipment_id: equipmentId,
        starts_at: startsAt,
        ends_at: endsAt,
        note: (payload["note"] as string | null) ?? null,
      };
      getState().maintenanceWindows.push(win);
      saveState();
      return { data: win, error: null };
    }

    if (this.op.kind === "delete") {
      const role = await this.currentRole();
      if (role !== "admin" && role !== "lab_manager") {
        return {
          data: null,
          error: { message: "Only lab managers can remove maintenance windows." },
        };
      }
      const id = this.filters["id"] as string;
      getState().maintenanceWindows = getState().maintenanceWindows.filter((m) => m.id !== id);
      saveState();
      return { data: null, error: null };
    }

    let rows = getState().maintenanceWindows.map((m) => ({
      id: m.id,
      equipment_id: m.equipment_id,
      starts_at: m.starts_at,
      ends_at: m.ends_at,
      note: m.note,
      equipment: (() => {
        const eq = getState().equipment.find((e) => e.id === m.equipment_id);
        return eq ? { name: eq.name } : null;
      })(),
    }));
    rows = [...rows].sort(
      (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime(),
    );
    if (this.limitN != null) rows = rows.slice(0, this.limitN);
    return { data: rows, error: null };
  }

  private joinBooking(b: MockBooking) {
    const eq = getState().equipment.find((e) => e.id === b.equipment_id);
    return {
      ...b,
      equipment: eq
        ? {
            id: eq.id,
            name: eq.name,
            category: eq.category,
            institutions: institutionFor(eq.institution_id)
              ? { name: institutionFor(eq.institution_id)!.name }
              : null,
          }
        : null,
    };
  }

  private async execBookings() {
    if (this.op.kind === "insert") return this.insertBooking(this.op.payload);
    if (this.op.kind === "update") return this.updateBooking(this.op.payload);

    const role = await this.currentRole();
    const user = await this.currentSessionUser();
    if (!user) {
      return { data: this.op.kind === "select" && this.op.single ? null : [], error: null };
    }

    let rows = getState().bookings;

    if (this.filters["id"]) {
      rows = rows.filter(
        (b) =>
          b.id === this.filters["id"] &&
          (b.user_id === user.id || role === "admin" || role === "lab_manager"),
      );
    } else if (role === "admin" || role === "lab_manager") {
      if (this.filters["user_id"]) {
        rows = rows.filter((b) => b.user_id === this.filters["user_id"]);
      }
    } else {
      rows = rows.filter((b) => b.user_id === user.id);
    }

    let joined = rows.map((b) => this.joinBooking(b));
    const sortCol = (this.orderCol ?? "created_at") as "starts_at" | "created_at";
    joined = [...joined].sort((a, b) => {
      const diff = new Date(a[sortCol]).getTime() - new Date(b[sortCol]).getTime();
      return this.orderAsc ? diff : -diff;
    });
    if (this.limitN != null) joined = joined.slice(0, this.limitN);

    if (this.op.kind === "select" && this.op.single) {
      const row = joined[0];
      return row
        ? { data: row, error: null }
        : { data: null, error: { message: "Booking not found." } };
    }
    return { data: joined, error: null };
  }

  private async insertBooking(payload: Record<string, unknown>) {
    const user = await this.currentSessionUser();
    if (!user) {
      return { data: null, error: { message: "Authentication required to create a booking." } };
    }
    const equipmentId = payload["equipment_id"] as string;
    const startsAt = payload["starts_at"] as string;
    const endsAt = payload["ends_at"] as string;
    const purpose = String(payload["purpose"] ?? "").trim();

    if (purpose.length < 10) {
      return { data: null, error: { message: "Purpose must be at least 10 characters." } };
    }
    const startMs = new Date(startsAt).getTime();
    const endMs = new Date(endsAt).getTime();
    if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) {
      return { data: null, error: { message: "End time must be after start time." } };
    }
    if (startMs < Date.now() - 60_000) {
      return { data: null, error: { message: "Cannot book a time slot in the past." } };
    }

    const equipment = getState().equipment.find((e) => e.id === equipmentId);
    if (!equipment) return { data: null, error: { message: "Instrument not found." } };
    if (equipment.status === "offline") {
      return { data: null, error: { message: "This instrument is currently offline." } };
    }
    if (hasConflict(equipmentId, startsAt, endsAt)) {
      return {
        data: null,
        error: {
          message: "This equipment is already booked or under maintenance for the selected time.",
        },
      };
    }

    const tier = (payload["requester_tier"] as TierId) ?? "student";
    const booking: MockBooking = {
      id: genId(),
      booking_code: genBookingCode(),
      equipment_id: equipmentId,
      user_id: user.id,
      starts_at: startsAt,
      ends_at: endsAt,
      status: "pending",
      purpose,
      sample_details: (payload["sample_details"] as string | null) ?? null,
      sample_status: "submitted",
      requester_tier: tier,
      price: priceFor(equipment, tier, startsAt, endsAt),
      created_at: new Date().toISOString(),
    };
    getState().bookings.push(booking);
    saveState();
    return { data: booking, error: null };
  }

  private async updateBooking(payload: Record<string, unknown>) {
    const user = await this.currentSessionUser();
    if (!user) {
      return { data: null, error: { message: "Authentication required." } };
    }
    const role = await this.currentRole();
    const isManager = role === "admin" || role === "lab_manager";

    const id = this.filters["id"] as string;
    const booking = getState().bookings.find((b) => b.id === id);
    if (!booking) return { data: null, error: { message: "Booking not found." } };

    const newStatus = payload["status"] as MockBooking["status"] | undefined;
    const newSampleStatus = payload["sample_status"] as MockBooking["sample_status"] | undefined;

    if (!isManager) {
      if (booking.user_id !== user.id) {
        return {
          data: null,
          error: { message: "You do not have permission to modify this booking." },
        };
      }
      if (newStatus !== "cancelled" || newSampleStatus !== undefined) {
        return {
          data: null,
          error: { message: "Only lab managers for this instrument can change a request." },
        };
      }
      if (booking.status !== "pending" && booking.status !== "approved") {
        return {
          data: null,
          error: { message: "Only pending or approved bookings can be cancelled." },
        };
      }
      booking.status = "cancelled";
      booking.sample_status = "submitted";
      saveState();
      return { data: booking, error: null };
    }

    if (newStatus) {
      booking.status = newStatus;
      if (newStatus === "approved" && !newSampleStatus) booking.sample_status = "received";
      else if (newStatus === "completed") booking.sample_status = "report_ready";
      else if (newStatus === "rejected" || newStatus === "cancelled") {
        booking.sample_status = "submitted";
      }
    }
    if (newSampleStatus) {
      booking.sample_status = newSampleStatus;
      if (newSampleStatus === "report_ready" && booking.status === "approved") {
        booking.status = "completed";
      }
    }
    saveState();
    return { data: booking, error: null };
  }

  then<TResult1 = { data: T; error: { message: string } | null }, TResult2 = never>(
    onfulfilled?:
      | ((value: {
          data: T;
          error: { message: string } | null;
        }) => TResult1 | PromiseLike<TResult1>)
      | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled as never, onrejected as never) as PromiseLike<
      TResult1 | TResult2
    >;
  }
}

class MockSupabaseClient {
  auth = new MockAuth();

  from(table: string) {
    return new MockQueryBuilder(table, this.auth);
  }

  rpc(fn: string, args: Record<string, unknown>) {
    if (fn === "get_busy_slots") {
      const equipmentId = args["_equipment_id"] as string;
      return Promise.resolve({ data: busySlotsFor(equipmentId), error: null });
    }
    return Promise.resolve({ data: null, error: { message: `Unknown RPC: ${fn}` } });
  }
}

let _mockClient: MockSupabaseClient | undefined;

/** Shared singleton so auth state (e.g. the signed-in session) is consistent across every import site. */
export function getMockSupabaseClient(): MockSupabaseClient {
  if (!_mockClient) _mockClient = new MockSupabaseClient();
  return _mockClient;
}
