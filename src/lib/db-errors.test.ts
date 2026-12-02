import { describe, expect, it } from "vitest";
import { friendlyDbError } from "./db-errors";

describe("friendlyDbError", () => {
  it("maps exclusion-constraint violations to a slot-taken message", () => {
    expect(
      friendlyDbError({
        code: "23P01",
        message: 'conflicting key value violates exclusion constraint "bookings_no_overlap"',
      }),
    ).toMatch(/just taken/);
  });
  it("passes through deliberate trigger messages", () => {
    expect(friendlyDbError({ message: "You cannot approve your own booking" })).toBe(
      "You cannot approve your own booking",
    );
    expect(friendlyDbError({ message: "This slot falls inside a maintenance window" })).toMatch(
      /maintenance window/,
    );
  });
  it("hides RLS and unknown internals", () => {
    expect(
      friendlyDbError({
        code: "42501",
        message: 'new row violates row-level security policy "x" for table "bookings"',
      }),
    ).toBe("You do not have permission to perform this action.");
    const unknown = friendlyDbError({
      message: 'relation "secret_table" does not exist at character 15',
    });
    expect(unknown).toBe("Something went wrong. Please try again.");
    expect(unknown).not.toContain("secret_table");
  });
  it("handles null and network errors", () => {
    expect(friendlyDbError(null)).toBe("Something went wrong. Please try again.");
    expect(friendlyDbError({ message: "TypeError: Failed to fetch" })).toMatch(/Network error/);
  });
});
