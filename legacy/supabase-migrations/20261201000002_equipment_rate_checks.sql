-- Rates feed server-side price computation; negative rates would produce
-- negative prices. Enforce sane values in the database, not just the form.
ALTER TABLE public.equipment
  ADD CONSTRAINT equipment_rates_nonnegative
  CHECK (
    rate_student >= 0 AND rate_researcher >= 0 AND rate_startup >= 0 AND rate_industry >= 0
  ),
  ADD CONSTRAINT equipment_name_not_blank CHECK (length(trim(name)) > 0);
