import { describe, expect, it } from "vitest";
import { getMockSupabaseClient } from "./mock-client";

describe("mock Supabase client", () => {
  it("signs in with the seeded demo manager account and exposes the admin role", async () => {
    const client = getMockSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: "admin@labsync.dev",
      password: "password123",
    });
    expect(error).toBeNull();
    expect(data.session?.user.email).toBe("admin@labsync.dev");

    const roles = await client.from("user_roles").eq("user_id", data.session!.user.id);
    expect((roles.data as { role: string }[]).map((r) => r.role)).toContain("admin");
  });

  it("rejects sign-in with a wrong password", async () => {
    const client = getMockSupabaseClient();
    const { error } = await client.auth.signInWithPassword({
      email: "admin@labsync.dev",
      password: "not-the-password",
    });
    expect(error).not.toBeNull();
  });

  it("does not escalate self-registered users even if email starts with admin", async () => {
    const client = getMockSupabaseClient();
    const { data, error } = await client.auth.signUp({
      email: `admin-attempt-${Date.now()}@example.com`,
      password: "password123",
      options: { data: { full_name: "External User" } },
    });
    expect(error).toBeNull();
    const roles = await client.from("user_roles").eq("user_id", data.session!.user.id);
    expect((roles.data as { role: string }[]).map((r) => r.role)).toEqual(["member"]);
  });

  it("lists the full mock equipment catalog with joined institutions", async () => {
    const client = getMockSupabaseClient();
    const { data, error } = await client
      .from("equipment")
      .select("*, institutions(*)")
      .order("name");
    expect(error).toBeNull();
    const rows = data as { id: string; institutions: { city: string } | null }[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.institutions !== null)).toBe(true);
  });

  it("creates a booking, reflects it in busy slots, and blocks an overlapping booking", async () => {
    const client = getMockSupabaseClient();
    await client.auth.signUp({
      email: `student-${Date.now()}@example.com`,
      password: "hunter2",
      options: { data: { full_name: "Test Student" } },
    });
    const { data: session } = await client.auth.getSession();
    const userId = session.session!.user.id;

    const equipmentId = "22222222-2222-2222-2222-222222222201";
    const startsAt = new Date(Date.now() + 86_400_000).toISOString();
    const endsAt = new Date(Date.now() + 86_400_000 + 3_600_000).toISOString();

    const inserted = await client
      .from("bookings")
      .insert({
        equipment_id: equipmentId,
        user_id: userId,
        starts_at: startsAt,
        ends_at: endsAt,
        purpose: "Testing the mock booking flow end to end",
        requester_tier: "student",
      })
      .select("booking_code")
      .single();
    expect(inserted.error).toBeNull();
    expect((inserted.data as { booking_code: string }).booking_code).toMatch(/^LS-/);

    const busy = await client.rpc("get_busy_slots", { _equipment_id: equipmentId });
    expect((busy.data as { kind: string }[]).some((s) => s.kind === "pending")).toBe(true);

    const conflict = await client
      .from("bookings")
      .insert({
        equipment_id: equipmentId,
        user_id: userId,
        starts_at: startsAt,
        ends_at: endsAt,
        purpose: "Overlapping booking that should be rejected",
        requester_tier: "student",
      })
      .select("booking_code")
      .single();
    expect(conflict.error).not.toBeNull();
  });

  it("only allows managers to approve/reject, while owners can cancel only their own bookings", async () => {
    const client = getMockSupabaseClient();
    const studentEmail = `student2-${Date.now()}@example.com`;
    await client.auth.signUp({ email: studentEmail, password: "hunter2" });
    const { data: studentSession } = await client.auth.getSession();
    const studentId = studentSession.session!.user.id;

    const created = await client
      .from("bookings")
      .insert({
        equipment_id: "22222222-2222-2222-2222-222222222202",
        user_id: studentId,
        starts_at: new Date(Date.now() + 172_800_000).toISOString(),
        ends_at: new Date(Date.now() + 172_800_000 + 3_600_000).toISOString(),
        purpose: "Booking that a non-manager should not be able to approve",
        requester_tier: "student",
      })
      .select("booking_code")
      .single();

    const own = await client.from("bookings").select("*");
    const ownBooking = (own.data as { id: string; booking_code: string }[]).find(
      (b) => b.booking_code === (created.data as { booking_code: string }).booking_code,
    )!;

    const deniedUpdate = await client
      .from("bookings")
      .update({ status: "approved" })
      .eq("id", ownBooking.id);
    expect(deniedUpdate.error).not.toBeNull();

    // Another member cannot cancel the first student's booking
    await client.auth.signUp({ email: `other-${Date.now()}@example.com`, password: "hunter2" });
    const crossCancel = await client
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("id", ownBooking.id);
    expect(crossCancel.error).not.toBeNull();

    // Owner CAN cancel their own booking
    await client.auth.signInWithPassword({ email: studentEmail, password: "hunter2" });
    const ownCancel = await client
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("id", ownBooking.id);
    expect(ownCancel.error).toBeNull();

    // Manager can approve a booking
    await client.auth.signInWithPassword({ email: "admin@labsync.dev", password: "password123" });
    const approved = await client
      .from("bookings")
      .update({ status: "approved" })
      .eq("id", ownBooking.id);
    expect(approved.error).toBeNull();
  });
});
