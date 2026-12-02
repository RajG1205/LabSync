-- Booking integrity hardening (audit findings 1, 2 and 3).
--
-- 1. New bookings ALWAYS start as status='pending' / sample_status='submitted',
--    whatever the client sends (previously an INSERT could carry
--    status='approved' because only UPDATEs were restricted).
-- 2. Status transitions are a closed state machine, enforced in the database.
--    Requesters may only cancel their own bookings; nobody may approve a
--    booking they requested themselves (separation of duties).
-- 3. Immutable columns (owner, equipment, code, times, tier, price, purpose,
--    sample details) cannot be changed after creation by anyone.
-- 4. Overlap protection is concurrency-safe:
--      * validate_booking() is now SECURITY DEFINER. Before, the overlap
--        SELECT ran as the caller, so RLS hid other users' bookings from it
--        and two different users could book the same slot.
--      * An exclusion constraint (btree_gist) is the final arbiter, so two
--        simultaneous transactions cannot both commit overlapping bookings.
--      * A per-equipment advisory lock serialises booking/maintenance checks,
--        which cannot be expressed as a single-table constraint.
-- 5. Maintenance windows cannot be created over live bookings.
--
-- Service-role / SQL-editor sessions (auth.uid() IS NULL) are treated as
-- trusted for status transitions but are still subject to every other rule.

CREATE EXTENSION IF NOT EXISTS btree_gist;

-- Refuse to add the constraint on top of already-conflicting data: that
-- needs a human decision (which booking should win?), not a silent change.
DO $$
DECLARE
  conflicts integer;
BEGIN
  SELECT count(*) INTO conflicts
  FROM public.bookings a
  JOIN public.bookings b
    ON a.equipment_id = b.equipment_id
   AND a.id < b.id
   AND a.status IN ('pending', 'approved')
   AND b.status IN ('pending', 'approved')
   AND a.starts_at < b.ends_at
   AND a.ends_at > b.starts_at;

  IF conflicts > 0 THEN
    RAISE EXCEPTION
      'Found % overlapping pending/approved booking pair(s). Resolve them (cancel or reject one of each pair) before applying this migration.',
      conflicts;
  END IF;
END $$;

ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (
    equipment_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (status IN ('pending', 'approved'));

ALTER TABLE public.maintenance_windows
  ADD CONSTRAINT maintenance_windows_range_check CHECK (ends_at > starts_at);

CREATE INDEX IF NOT EXISTS maintenance_windows_equipment_range_idx
  ON public.maintenance_windows
  USING gist (equipment_id, tstzrange(starts_at, ends_at, '[)'));

-- The sample-status trigger ran before validation and mutated sample_status,
-- which made the immutability check unreliable. Its logic now lives inside
-- validate_booking().
DROP TRIGGER IF EXISTS bookings_sync_sample_status ON public.bookings;
DROP FUNCTION IF EXISTS public.sync_sample_status();

CREATE OR REPLACE FUNCTION public.validate_booking()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  eq public.equipment%ROWTYPE;
  actor uuid := auth.uid();
  is_staff boolean := false;
  duration_hours numeric;
  status_changed boolean := false;
BEGIN
  -- Serialise every booking/maintenance check for this instrument.
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.equipment_id::text, 0));

  IF actor IS NOT NULL THEN
    is_staff := public.has_role(actor, 'admin') OR public.has_role(actor, 'lab_manager');
  END IF;

  IF NEW.ends_at <= NEW.starts_at THEN
    RAISE EXCEPTION 'End time must be after start time';
  END IF;

  IF length(trim(COALESCE(NEW.purpose, ''))) < 10 THEN
    RAISE EXCEPTION 'Experiment purpose must be at least 10 characters';
  END IF;

  duration_hours := EXTRACT(EPOCH FROM (NEW.ends_at - NEW.starts_at)) / 3600.0;
  IF duration_hours > 12 THEN
    RAISE EXCEPTION 'Single booking duration cannot exceed 12 hours';
  END IF;

  SELECT * INTO eq FROM public.equipment WHERE id = NEW.equipment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown equipment';
  END IF;

  IF TG_OP = 'INSERT' THEN
    -- Never trust client-supplied workflow state.
    NEW.status := 'pending';
    NEW.sample_status := 'submitted';

    IF NEW.starts_at < now() THEN
      RAISE EXCEPTION 'Cannot book a time slot in the past';
    END IF;

    IF eq.status = 'offline' THEN
      RAISE EXCEPTION 'Instrument is currently offline';
    END IF;

    NEW.price := round(duration_hours * CASE NEW.requester_tier
      WHEN 'student' THEN eq.rate_student
      WHEN 'researcher' THEN eq.rate_researcher
      WHEN 'startup' THEN eq.rate_startup
      ELSE eq.rate_industry
    END, 2);

  ELSE -- UPDATE
    IF NEW.id IS DISTINCT FROM OLD.id
      OR NEW.user_id IS DISTINCT FROM OLD.user_id
      OR NEW.equipment_id IS DISTINCT FROM OLD.equipment_id
      OR NEW.booking_code IS DISTINCT FROM OLD.booking_code
      OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
      OR NEW.ends_at IS DISTINCT FROM OLD.ends_at
      OR NEW.requester_tier IS DISTINCT FROM OLD.requester_tier
      OR NEW.price IS DISTINCT FROM OLD.price
      OR NEW.purpose IS DISTINCT FROM OLD.purpose
      OR NEW.sample_details IS DISTINCT FROM OLD.sample_details
      OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Immutable booking fields cannot be modified';
    END IF;

    status_changed := NEW.status IS DISTINCT FROM OLD.status;

    IF actor IS NOT NULL AND NOT is_staff THEN
      IF OLD.user_id IS DISTINCT FROM actor THEN
        RAISE EXCEPTION 'Not authorized to modify this booking';
      END IF;
      IF NOT status_changed OR NEW.status <> 'cancelled' THEN
        RAISE EXCEPTION 'Requesters can only cancel their own pending or approved bookings';
      END IF;
      IF NEW.sample_status IS DISTINCT FROM OLD.sample_status THEN
        RAISE EXCEPTION 'Sample status can only be changed by facility staff';
      END IF;
    END IF;

    IF status_changed THEN
      IF NOT (
        (OLD.status = 'pending'  AND NEW.status IN ('approved', 'rejected', 'cancelled'))
        OR (OLD.status = 'approved' AND NEW.status IN ('completed', 'cancelled'))
      ) THEN
        RAISE EXCEPTION 'Invalid booking status transition: % -> %', OLD.status, NEW.status;
      END IF;

      IF NEW.status = 'approved' AND actor IS NOT NULL AND OLD.user_id = actor THEN
        RAISE EXCEPTION 'You cannot approve your own booking';
      END IF;

      -- Derived sample status follows the booking status.
      NEW.sample_status := CASE NEW.status
        WHEN 'approved'  THEN 'received'::public.sample_status
        WHEN 'completed' THEN 'report_ready'::public.sample_status
        ELSE 'submitted'::public.sample_status
      END;
    ELSIF NEW.sample_status IS DISTINCT FROM OLD.sample_status AND NEW.status <> 'approved' THEN
      RAISE EXCEPTION 'Sample status can only be advanced on approved bookings';
    END IF;
  END IF;

  -- Slot checks: on creation, and when a booking becomes approved.
  IF NEW.status IN ('pending', 'approved')
     AND (TG_OP = 'INSERT' OR (status_changed AND NEW.status = 'approved')) THEN
    IF EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.equipment_id = NEW.equipment_id
        AND b.id <> NEW.id
        AND b.status IN ('pending', 'approved')
        AND b.starts_at < NEW.ends_at
        AND b.ends_at > NEW.starts_at
    ) THEN
      RAISE EXCEPTION 'This slot overlaps an existing booking';
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.maintenance_windows m
      WHERE m.equipment_id = NEW.equipment_id
        AND m.starts_at < NEW.ends_at
        AND m.ends_at > NEW.starts_at
    ) THEN
      RAISE EXCEPTION 'This slot falls inside a maintenance window';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Maintenance windows may not be scheduled over live bookings.
CREATE OR REPLACE FUNCTION public.validate_maintenance_window()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(NEW.equipment_id::text, 0));

  IF NEW.ends_at <= NEW.starts_at THEN
    RAISE EXCEPTION 'Maintenance end must be after its start';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.equipment_id = NEW.equipment_id
      AND b.status IN ('pending', 'approved')
      AND b.starts_at < NEW.ends_at
      AND b.ends_at > NEW.starts_at
  ) THEN
    RAISE EXCEPTION 'Maintenance window conflicts with an existing booking; reschedule or cancel it first';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS maintenance_windows_validate ON public.maintenance_windows;
CREATE TRIGGER maintenance_windows_validate
  BEFORE INSERT OR UPDATE ON public.maintenance_windows
  FOR EACH ROW EXECUTE FUNCTION public.validate_maintenance_window();

-- No policy ever allowed DELETE on bookings; remove the dormant grant too.
REVOKE DELETE ON public.bookings FROM authenticated;

REVOKE ALL ON FUNCTION public.validate_booking() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.validate_maintenance_window() FROM PUBLIC, anon, authenticated;
