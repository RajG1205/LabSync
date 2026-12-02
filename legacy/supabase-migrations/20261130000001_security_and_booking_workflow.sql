-- Hardens booking update permissions and input validation at the database layer.
-- Non-managers may only cancel their own pending/approved bookings and cannot
-- self-approve, alter pricing, or mutate immutable booking attributes.

CREATE OR REPLACE FUNCTION public.validate_booking()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  eq RECORD;
  duration_hours numeric;
  computed_price numeric;
  is_staff boolean;
BEGIN
  IF NEW.ends_at <= NEW.starts_at THEN
    RAISE EXCEPTION 'End time must be after start time';
  END IF;

  IF length(trim(COALESCE(NEW.purpose, ''))) < 10 THEN
    RAISE EXCEPTION 'Experiment purpose must be at least 10 characters';
  END IF;

  IF TG_OP = 'INSERT' AND NEW.starts_at < now() THEN
    RAISE EXCEPTION 'Cannot book a time slot in the past';
  END IF;

  duration_hours := EXTRACT(EPOCH FROM (NEW.ends_at - NEW.starts_at)) / 3600.0;
  IF duration_hours > 12 THEN
    RAISE EXCEPTION 'Single booking duration cannot exceed 12 hours';
  END IF;

  IF TG_OP = 'UPDATE' THEN
    is_staff := public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'lab_manager');

    IF NOT is_staff THEN
      IF OLD.user_id IS DISTINCT FROM auth.uid() THEN
        RAISE EXCEPTION 'Not authorized to modify this booking';
      END IF;
      IF NEW.status <> 'cancelled' OR OLD.status NOT IN ('pending', 'approved') THEN
        RAISE EXCEPTION 'Requesters can only cancel their own pending or approved bookings';
      END IF;
      IF NEW.equipment_id IS DISTINCT FROM OLD.equipment_id
        OR NEW.user_id IS DISTINCT FROM OLD.user_id
        OR NEW.booking_code IS DISTINCT FROM OLD.booking_code
        OR NEW.starts_at IS DISTINCT FROM OLD.starts_at
        OR NEW.ends_at IS DISTINCT FROM OLD.ends_at
        OR NEW.requester_tier IS DISTINCT FROM OLD.requester_tier
        OR NEW.price IS DISTINCT FROM OLD.price THEN
        RAISE EXCEPTION 'Immutable booking fields cannot be modified';
      END IF;
    END IF;
  END IF;

  IF NEW.status IN ('pending', 'approved') THEN
    IF EXISTS (SELECT 1 FROM public.bookings b WHERE b.equipment_id = NEW.equipment_id AND b.id <> NEW.id
        AND b.status IN ('pending','approved') AND b.starts_at < NEW.ends_at AND b.ends_at > NEW.starts_at) THEN
      RAISE EXCEPTION 'This slot overlaps an existing booking';
    END IF;

    IF EXISTS (SELECT 1 FROM public.maintenance_windows m WHERE m.equipment_id = NEW.equipment_id
        AND m.starts_at < NEW.ends_at AND m.ends_at > NEW.starts_at) THEN
      RAISE EXCEPTION 'This slot falls inside a maintenance window';
    END IF;
  END IF;

  SELECT * INTO eq FROM public.equipment WHERE id = NEW.equipment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unknown equipment';
  END IF;

  IF TG_OP = 'INSERT' AND eq.status = 'offline' THEN
    RAISE EXCEPTION 'Instrument is currently offline';
  END IF;

  computed_price := duration_hours * CASE NEW.requester_tier
    WHEN 'student' THEN eq.rate_student
    WHEN 'researcher' THEN eq.rate_researcher
    WHEN 'startup' THEN eq.rate_startup
    ELSE eq.rate_industry
  END;

  NEW.price := round(computed_price, 2);

  RETURN NEW;
END; $$;
