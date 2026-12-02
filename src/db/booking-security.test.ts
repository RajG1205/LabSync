/**
 * Database-level security tests.
 *
 * These apply the historical booking migrations in legacy/supabase-migrations to an in-process
 * PostgreSQL (PGlite) and exercise them as the `authenticated` role with
 * RLS enabled, so they verify what the database enforces — not what the UI
 * hides. The test's compatibility `auth` schema is stubbed minimally (auth.users, auth.uid()).
 *
 * Limitation: PGlite is single-connection, so true parallel transactions are
 * not simulated. The concurrency guarantee is verified by showing that the
 * exclusion constraint rejects overlaps even when the trigger check is
 * bypassed, and that the trigger itself sees other users' bookings
 * (previously hidden by RLS).
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

const MIGRATIONS_DIR = join(process.cwd(), "legacy", "supabase-migrations");

const ALICE = "aaaaaaaa-0000-0000-0000-000000000001";
const BOB = "bbbbbbbb-0000-0000-0000-000000000002";
const MANAGER = "cccccccc-0000-0000-0000-000000000003";
const MANAGER2 = "dddddddd-0000-0000-0000-000000000004";
const FTIR = "22222222-2222-2222-2222-222222222205"; // student rate 200/h, no maintenance in seed
const UV_VIS = "22222222-2222-2222-2222-222222222212"; // student rate 150/h, no maintenance in seed
const OTHER_EQ = "22222222-2222-2222-2222-222222222218";

let db: PGlite;

const hoursFromNow = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

async function asUser<T>(userId: string | null, fn: () => Promise<T>): Promise<T> {
  await db.exec("SET ROLE authenticated");
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false)", [userId ?? ""]);
  try {
    return await fn();
  } finally {
    await db.exec("RESET ROLE");
    await db.query("SELECT set_config('request.jwt.claim.sub', '', false)");
  }
}

type NewBooking = {
  user: string;
  equipment?: string;
  startH?: number;
  endH?: number;
  status?: string;
  sampleStatus?: string;
  price?: number;
  tier?: string;
};

async function insertBooking(b: NewBooking) {
  return db.query<{
    id: string;
    status: string;
    sample_status: string;
    price: string;
    user_id: string;
  }>(
    `INSERT INTO public.bookings
       (equipment_id, user_id, starts_at, ends_at, status, sample_status, purpose, requester_tier, price)
     VALUES ($1, $2, $3::timestamptz, $4::timestamptz, $5::public.booking_status,
             $6::public.sample_status, 'Characterise thin-film samples', $7, $8)
     RETURNING id, status, sample_status, price, user_id`,
    [
      b.equipment ?? FTIR,
      b.user,
      hoursFromNow(b.startH ?? 24),
      hoursFromNow(b.endH ?? 26),
      b.status ?? "pending",
      b.sampleStatus ?? "submitted",
      b.tier ?? "student",
      b.price ?? 400,
    ],
  );
}

/** Seed a booking as superuser (bypasses RLS, still runs triggers) and return its id. */
async function seedBooking(b: NewBooking): Promise<string> {
  const res = await insertBooking(b);
  return res.rows[0]!.id;
}

async function statusOf(id: string) {
  const r = await db.query<{ status: string; sample_status: string }>(
    "SELECT status, sample_status FROM public.bookings WHERE id = $1",
    [id],
  );
  return r.rows[0]!;
}

beforeAll(async () => {
  db = new PGlite({ extensions: { btree_gist } });

  await db.exec(`
    CREATE ROLE anon NOLOGIN;
    CREATE ROLE authenticated NOLOGIN;
    CREATE ROLE service_role NOLOGIN BYPASSRLS;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (
      id uuid PRIMARY KEY,
      email text,
      raw_user_meta_data jsonb DEFAULT '{}'::jsonb
    );
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
    $$;
    GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
    GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
  `);

  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (const f of files) {
    await db.exec(readFileSync(join(MIGRATIONS_DIR, f), "utf8"));
  }

  for (const [id, email] of [
    [ALICE, "alice@example.test"],
    [BOB, "bob@example.test"],
    [MANAGER, "manager@example.test"],
    [MANAGER2, "manager2@example.test"],
  ]) {
    await db.query("INSERT INTO auth.users (id, email) VALUES ($1, $2)", [id, email]);
  }
  await db.query("INSERT INTO public.user_roles (user_id, role) VALUES ($1, 'lab_manager')", [
    MANAGER,
  ]);
  await db.query("INSERT INTO public.user_roles (user_id, role) VALUES ($1, 'lab_manager')", [
    MANAGER2,
  ]);
}, 60_000);

afterAll(async () => {
  await db.close();
});

beforeEach(async () => {
  await db.exec("TRUNCATE public.bookings");
  await db.exec("DELETE FROM public.maintenance_windows WHERE note LIKE 'test:%'");
});

describe("finding 1 — new bookings cannot be self-approved at INSERT", () => {
  it("forces status to pending even when the client sends 'approved'", async () => {
    const res = await asUser(ALICE, () => insertBooking({ user: ALICE, status: "approved" }));
    expect(res.rows[0]!.status).toBe("pending");
  });

  it("forces sample_status to submitted even when the client sends 'report_ready'", async () => {
    const res = await asUser(ALICE, () =>
      insertBooking({ user: ALICE, status: "approved", sampleStatus: "report_ready" }),
    );
    expect(res.rows[0]!.sample_status).toBe("submitted");
  });

  it("forces pending for staff-created bookings as well", async () => {
    const res = await asUser(MANAGER, () => insertBooking({ user: MANAGER, status: "approved" }));
    expect(res.rows[0]!.status).toBe("pending");
  });

  it("rejects inserting a booking on behalf of another user (RLS)", async () => {
    await expect(asUser(ALICE, () => insertBooking({ user: BOB }))).rejects.toThrow(
      /row-level security/i,
    );
  });
});

describe("finding 2 — booking update authorisation", () => {
  it("blocks a requester approving their own booking", async () => {
    const id = await seedBooking({ user: ALICE });
    await expect(
      asUser(ALICE, () =>
        db.query("UPDATE public.bookings SET status = 'approved' WHERE id = $1", [id]),
      ),
    ).rejects.toThrow(/only cancel/i);
    expect((await statusOf(id)).status).toBe("pending");
  });

  it("blocks a lab manager approving their own booking", async () => {
    const id = await seedBooking({ user: MANAGER });
    await expect(
      asUser(MANAGER, () =>
        db.query("UPDATE public.bookings SET status = 'approved' WHERE id = $1", [id]),
      ),
    ).rejects.toThrow(/cannot approve your own/i);
    expect((await statusOf(id)).status).toBe("pending");
  });

  it("lets a different manager approve it and advances sample_status", async () => {
    const id = await seedBooking({ user: ALICE });
    await asUser(MANAGER, () =>
      db.query("UPDATE public.bookings SET status = 'approved' WHERE id = $1", [id]),
    );
    expect(await statusOf(id)).toEqual({ status: "approved", sample_status: "received" });
  });

  it("does not let a user modify another user's booking (row is invisible/untouchable)", async () => {
    const id = await seedBooking({ user: BOB });
    const res = await asUser(ALICE, () =>
      db.query("UPDATE public.bookings SET status = 'cancelled' WHERE id = $1", [id]),
    );
    expect(res.affectedRows).toBe(0);
    expect((await statusOf(id)).status).toBe("pending");
  });

  it("does not let a user read another user's booking", async () => {
    await seedBooking({ user: BOB });
    const res = await asUser(ALICE, () => db.query("SELECT id FROM public.bookings"));
    expect(res.rows).toHaveLength(0);
  });

  it("lets a requester cancel their own pending and approved bookings", async () => {
    const pending = await seedBooking({ user: ALICE, startH: 24, endH: 26 });
    const approved = await seedBooking({ user: ALICE, startH: 30, endH: 32 });
    await asUser(MANAGER, () =>
      db.query("UPDATE public.bookings SET status = 'approved' WHERE id = $1", [approved]),
    );
    await asUser(ALICE, async () => {
      await db.query("UPDATE public.bookings SET status = 'cancelled' WHERE id = $1", [pending]);
      await db.query("UPDATE public.bookings SET status = 'cancelled' WHERE id = $1", [approved]);
    });
    expect((await statusOf(pending)).status).toBe("cancelled");
    expect(await statusOf(approved)).toEqual({ status: "cancelled", sample_status: "submitted" });
  });

  it("does not let a requester touch sample_status", async () => {
    const id = await seedBooking({ user: ALICE });
    await expect(
      asUser(ALICE, () =>
        db.query("UPDATE public.bookings SET sample_status = 'report_ready' WHERE id = $1", [id]),
      ),
    ).rejects.toThrow();
    expect((await statusOf(id)).sample_status).toBe("submitted");
  });

  it("rejects invalid status transitions (rejected -> approved, cancelled -> pending)", async () => {
    const id = await seedBooking({ user: ALICE });
    await asUser(MANAGER, () =>
      db.query("UPDATE public.bookings SET status = 'rejected' WHERE id = $1", [id]),
    );
    await expect(
      asUser(MANAGER2, () =>
        db.query("UPDATE public.bookings SET status = 'approved' WHERE id = $1", [id]),
      ),
    ).rejects.toThrow(/invalid booking status transition/i);
  });
});

describe("immutable fields and price integrity", () => {
  it("computes price server-side and ignores the client price", async () => {
    const res = await asUser(ALICE, () =>
      insertBooking({ user: ALICE, price: 0, startH: 24, endH: 26 }),
    );
    expect(Number(res.rows[0]!.price)).toBe(400); // 2h x student rate 200
  });

  it("rejects price tampering on update", async () => {
    const id = await seedBooking({ user: ALICE });
    await expect(
      asUser(ALICE, () => db.query("UPDATE public.bookings SET price = 1 WHERE id = $1", [id])),
    ).rejects.toThrow(/immutable/i);
  });

  it.each([
    ["equipment_id", `equipment_id = '${OTHER_EQ}'`],
    ["user_id", `user_id = '${BOB}'`],
    ["starts_at", `starts_at = starts_at + interval '1 day', ends_at = ends_at + interval '1 day'`],
    ["requester_tier", `requester_tier = 'industry'`],
    ["booking_code", `booking_code = 'LS-HACKED'`],
    ["purpose", `purpose = 'Something else entirely'`],
  ])("rejects changing immutable field %s", async (_name, setClause) => {
    const id = await seedBooking({ user: ALICE });
    await expect(
      asUser(ALICE, () => db.query(`UPDATE public.bookings SET ${setClause} WHERE id = $1`, [id])),
    ).rejects.toThrow();
  });

  it("rejects immutable-field changes by staff too", async () => {
    const id = await seedBooking({ user: ALICE });
    await expect(
      asUser(MANAGER, () =>
        db.query("UPDATE public.bookings SET user_id = $2 WHERE id = $1", [id, MANAGER]),
      ),
    ).rejects.toThrow(/immutable/i);
  });
});

describe("finding 3 — overlap and maintenance protection", () => {
  it("blocks overlapping bookings made by DIFFERENT users (trigger sees all rows)", async () => {
    await asUser(ALICE, () => insertBooking({ user: ALICE, startH: 24, endH: 28 }));
    await expect(
      asUser(BOB, () => insertBooking({ user: BOB, startH: 26, endH: 30 })),
    ).rejects.toThrow(/overlaps/i);
  });

  it("exclusion constraint rejects overlaps even if the trigger check is bypassed", async () => {
    await insertBooking({ user: ALICE, startH: 24, endH: 28 });
    await db.exec("ALTER TABLE public.bookings DISABLE TRIGGER bookings_validate");
    try {
      await expect(insertBooking({ user: BOB, startH: 27, endH: 29 })).rejects.toMatchObject({
        code: "23P01",
      });
    } finally {
      await db.exec("ALTER TABLE public.bookings ENABLE TRIGGER bookings_validate");
    }
  });

  it("allows back-to-back slots and the same slot on different equipment", async () => {
    await insertBooking({ user: ALICE, startH: 24, endH: 26 });
    await expect(insertBooking({ user: BOB, startH: 26, endH: 28 })).resolves.toBeDefined();
    await expect(
      insertBooking({ user: BOB, equipment: UV_VIS, startH: 24, endH: 26 }),
    ).resolves.toBeDefined();
  });

  it("frees the slot once a booking is cancelled or rejected", async () => {
    const id = await seedBooking({ user: ALICE, startH: 24, endH: 26 });
    await asUser(ALICE, () =>
      db.query("UPDATE public.bookings SET status = 'cancelled' WHERE id = $1", [id]),
    );
    await expect(
      asUser(BOB, () => insertBooking({ user: BOB, startH: 24, endH: 26 })),
    ).resolves.toBeDefined();
  });

  it("blocks bookings inside a maintenance window", async () => {
    await db.query(
      `INSERT INTO public.maintenance_windows (equipment_id, starts_at, ends_at, note)
       VALUES ($1, $2::timestamptz, $3::timestamptz, 'test: service')`,
      [UV_VIS, hoursFromNow(48), hoursFromNow(56)],
    );
    await expect(
      asUser(ALICE, () => insertBooking({ user: ALICE, equipment: UV_VIS, startH: 50, endH: 52 })),
    ).rejects.toThrow(/maintenance window/i);
  });

  it("blocks scheduling maintenance over an existing booking", async () => {
    await insertBooking({ user: ALICE, equipment: UV_VIS, startH: 72, endH: 74 });
    await expect(
      asUser(MANAGER, () =>
        db.query(
          `INSERT INTO public.maintenance_windows (equipment_id, starts_at, ends_at, note)
           VALUES ($1, $2::timestamptz, $3::timestamptz, 'test: conflict')`,
          [UV_VIS, hoursFromNow(70), hoursFromNow(80)],
        ),
      ),
    ).rejects.toThrow(/conflicts with an existing booking/i);
  });

  it("rejects past, zero-length and over-long bookings", async () => {
    await expect(insertBooking({ user: ALICE, startH: -5, endH: -3 })).rejects.toThrow(/past/i);
    await expect(insertBooking({ user: ALICE, startH: 24, endH: 24 })).rejects.toThrow(/End time/i);
    await expect(insertBooking({ user: ALICE, startH: 24, endH: 40 })).rejects.toThrow(/12 hours/i);
  });
});

describe("administrative operations are protected in PostgreSQL", () => {
  it("rejects equipment writes by ordinary members", async () => {
    await expect(
      asUser(ALICE, () =>
        db.query(
          `INSERT INTO public.equipment (institution_id, name, category, manufacturer)
           VALUES ('11111111-1111-1111-1111-111111111101', 'Rogue', 'SEM', 'None')`,
        ),
      ),
    ).rejects.toThrow(/row-level security/i);
  });

  it("silently affects zero rows when a member updates equipment", async () => {
    const res = await asUser(ALICE, () =>
      db.query("UPDATE public.equipment SET rate_student = 0 WHERE id = $1", [FTIR]),
    );
    expect(res.affectedRows).toBe(0);
  });

  it("rejects maintenance-window writes by ordinary members", async () => {
    await expect(
      asUser(ALICE, () =>
        db.query(
          `INSERT INTO public.maintenance_windows (equipment_id, starts_at, ends_at, note)
           VALUES ($1, now() + interval '5 days', now() + interval '6 days', 'test: rogue')`,
          [UV_VIS],
        ),
      ),
    ).rejects.toThrow(/row-level security/i);
  });

  it("does not let members grant themselves a role", async () => {
    await expect(
      asUser(ALICE, () =>
        db.query("INSERT INTO public.user_roles (user_id, role) VALUES ($1, 'admin')", [ALICE]),
      ),
    ).rejects.toThrow();
  });

  it("does not expose the equipment table or profiles to anonymous visitors", async () => {
    await db.exec("SET ROLE anon");
    try {
      await expect(db.query("SELECT * FROM public.equipment")).rejects.toThrow(
        /permission denied/i,
      );
      await expect(db.query("SELECT * FROM public.profiles")).rejects.toThrow(/permission denied/i);
    } finally {
      await db.exec("RESET ROLE");
    }
  });
});
