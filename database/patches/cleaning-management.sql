-- BrewTrack cleaning management: per-type schedules, RPC updates, storage, seed checklists.
-- Run in Supabase SQL Editor after brewtrack-schema.sql

CREATE TABLE IF NOT EXISTS public.machine_cleaning_schedules (
  machine_id uuid NOT NULL REFERENCES public.machines (id) ON DELETE CASCADE,
  cleaning_type public.cleaning_type NOT NULL,
  interval_days integer NOT NULL CHECK (interval_days > 0),
  last_cleaned_at timestamptz,
  next_due_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (machine_id, cleaning_type)
);
CREATE INDEX IF NOT EXISTS machine_cleaning_schedules_next_due_idx
  ON public.machine_cleaning_schedules (machine_id, next_due_at);

CREATE TRIGGER machine_cleaning_schedules_set_updated_at
  BEFORE UPDATE ON public.machine_cleaning_schedules
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.machine_cleaning_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY machine_cleaning_schedules_select ON public.machine_cleaning_schedules
  FOR SELECT TO authenticated USING (public.is_active_user());

CREATE POLICY machine_cleaning_schedules_admin_write ON public.machine_cleaning_schedules
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.default_interval_for_cleaning_type(p_type public.cleaning_type)
RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_type
    WHEN 'routine'::public.cleaning_type THEN 1
    WHEN 'sanitation'::public.cleaning_type THEN 1
    WHEN 'deep'::public.cleaning_type THEN 7
    WHEN 'descale'::public.cleaning_type THEN 30
    WHEN 'other'::public.cleaning_type THEN 14
    ELSE 7
  END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_machine_cleaning_schedules(p_machine_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t public.cleaning_type;
BEGIN
  FOREACH t IN ARRAY enum_range(NULL::public.cleaning_type) LOOP
    INSERT INTO public.machine_cleaning_schedules (machine_id, cleaning_type, interval_days)
    VALUES (p_machine_id, t, public.default_interval_for_cleaning_type(t))
    ON CONFLICT (machine_id, cleaning_type) DO NOTHING;
  END LOOP;
END;
$$;
GRANT EXECUTE ON FUNCTION public.ensure_machine_cleaning_schedules(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.sync_machine_cleaning_summary(p_machine_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_daily_last timestamptz;
  v_next_due timestamptz;
BEGIN
  SELECT last_cleaned_at INTO v_daily_last
  FROM public.machine_cleaning_schedules
  WHERE machine_id = p_machine_id AND cleaning_type = 'routine'::public.cleaning_type;

  SELECT MIN(next_due_at) INTO v_next_due
  FROM public.machine_cleaning_schedules
  WHERE machine_id = p_machine_id AND next_due_at IS NOT NULL;

  PERFORM set_config('app.allow_machine_cleaning_update', 'true', true);
  UPDATE public.machines SET
    last_cleaned_at = COALESCE(v_daily_last, last_cleaned_at),
    next_cleaning_at = v_next_due,
    updated_at = now()
  WHERE id = p_machine_id;
  PERFORM set_config('app.allow_machine_cleaning_update', 'false', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.create_cleaning_log(
  p_machine_id uuid,
  p_cleaning_type public.cleaning_type,
  p_cleaned_at timestamptz DEFAULT now(),
  p_notes text DEFAULT NULL,
  p_checklist_items jsonb DEFAULT '[]'::jsonb
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_role public.user_role;
  v_log_id uuid;
  v_interval integer;
  v_item jsonb;
  v_checklist_id uuid;
  v_completed boolean;
  v_model_id uuid;
  v_required record;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  SELECT role INTO v_role FROM public.profiles WHERE id = v_user_id AND is_active = true;
  IF v_role IS NULL THEN RAISE EXCEPTION 'User profile is inactive or missing'; END IF;
  IF v_role NOT IN ('admin'::public.user_role, 'cleaning_staff'::public.user_role) THEN
    RAISE EXCEPTION 'Only cleaning staff and administrators may create cleaning logs';
  END IF;
  IF p_cleaned_at > now() + interval '1 minute' THEN
    RAISE EXCEPTION 'cleaned_at cannot be in the future';
  END IF;

  SELECT m.model_id INTO v_model_id
  FROM public.machines m WHERE m.id = p_machine_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Machine not found'; END IF;

  PERFORM public.ensure_machine_cleaning_schedules(p_machine_id);

  SELECT interval_days INTO v_interval
  FROM public.machine_cleaning_schedules
  WHERE machine_id = p_machine_id AND cleaning_type = p_cleaning_type;
  IF v_interval IS NULL THEN
    v_interval := public.default_interval_for_cleaning_type(p_cleaning_type);
  END IF;

  FOR v_required IN
    SELECT cc.id
    FROM public.cleaning_checklists cc
    WHERE cc.cleaning_type = p_cleaning_type
      AND cc.is_required = true
      AND (cc.machine_model_id IS NULL OR cc.machine_model_id = v_model_id)
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(p_checklist_items) elem
      WHERE (elem ->> 'checklist_item_id')::uuid = v_required.id
        AND COALESCE((elem ->> 'is_completed')::boolean, false) = true
    ) THEN
      RAISE EXCEPTION 'Required checklist items must be completed before submitting';
    END IF;
  END LOOP;

  INSERT INTO public.cleaning_logs (machine_id, performed_by, cleaning_type, cleaned_at, notes)
  VALUES (p_machine_id, v_user_id, p_cleaning_type, p_cleaned_at, p_notes)
  RETURNING id INTO v_log_id;

  IF jsonb_typeof(p_checklist_items) <> 'array' THEN
    RAISE EXCEPTION 'p_checklist_items must be a JSON array';
  END IF;
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_checklist_items) LOOP
    v_checklist_id := (v_item ->> 'checklist_item_id')::uuid;
    v_completed := COALESCE((v_item ->> 'is_completed')::boolean, false);
    IF v_checklist_id IS NULL THEN
      RAISE EXCEPTION 'Each checklist item requires checklist_item_id';
    END IF;
    IF NOT EXISTS (
      SELECT 1 FROM public.cleaning_checklists cc
      WHERE cc.id = v_checklist_id AND cc.cleaning_type = p_cleaning_type
        AND (cc.machine_model_id IS NULL OR cc.machine_model_id = v_model_id)
    ) THEN
      RAISE EXCEPTION 'Invalid checklist item % for this machine and cleaning type', v_checklist_id;
    END IF;
    INSERT INTO public.cleaning_log_items (cleaning_log_id, checklist_item_id, is_completed)
    VALUES (v_log_id, v_checklist_id, v_completed);
  END LOOP;

  INSERT INTO public.machine_cleaning_schedules (machine_id, cleaning_type, interval_days, last_cleaned_at, next_due_at)
  VALUES (
    p_machine_id,
    p_cleaning_type,
    v_interval,
    p_cleaned_at,
    p_cleaned_at + make_interval(days => v_interval)
  )
  ON CONFLICT (machine_id, cleaning_type) DO UPDATE SET
    last_cleaned_at = EXCLUDED.last_cleaned_at,
    next_due_at = EXCLUDED.next_due_at,
    updated_at = now();

  PERFORM public.sync_machine_cleaning_summary(p_machine_id);
  RETURN v_log_id;
END;
$$;

-- Seed schedules for existing machines
DO $$
DECLARE
  m uuid;
BEGIN
  FOR m IN SELECT id FROM public.machines LOOP
    PERFORM public.ensure_machine_cleaning_schedules(m);
  END LOOP;
END;
$$;

-- Default global checklist items (admin can extend per model later)
INSERT INTO public.cleaning_checklists (cleaning_type, task_name, display_order, is_required)
SELECT v.cleaning_type, v.task_name, v.display_order, v.is_required
FROM (VALUES
  ('routine'::public.cleaning_type, 'Clean the external machine surface', 1, true),
  ('routine'::public.cleaning_type, 'Clean the coffee dispensing area', 2, true),
  ('routine'::public.cleaning_type, 'Clean the drip tray', 3, true),
  ('routine'::public.cleaning_type, 'Empty and clean the waste container', 4, true),
  ('sanitation'::public.cleaning_type, 'Clean the milk system', 1, true),
  ('sanitation'::public.cleaning_type, 'Rinse and sanitize milk lines', 2, true),
  ('deep'::public.cleaning_type, 'Complete the deep-cleaning cycle', 1, true),
  ('deep'::public.cleaning_type, 'Clean internal brew head components', 2, true),
  ('descale'::public.cleaning_type, 'Run descaling program', 1, true),
  ('descale'::public.cleaning_type, 'Flush system after descaling', 2, true),
  ('other'::public.cleaning_type, 'Clean or replace filters', 1, true)
) AS v(cleaning_type, task_name, display_order, is_required)
WHERE NOT EXISTS (
  SELECT 1 FROM public.cleaning_checklists c
  WHERE c.machine_model_id IS NULL
    AND c.cleaning_type = v.cleaning_type
    AND c.task_name = v.task_name
);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'cleaning-photos',
  'cleaning-photos',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY cleaning_photos_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'cleaning-photos' AND public.is_active_user());

CREATE POLICY cleaning_photos_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'cleaning-photos'
    AND public.is_active_user()
    AND (public.is_cleaning_staff() OR public.is_admin())
  );

CREATE POLICY cleaning_photos_delete_admin ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'cleaning-photos' AND public.is_admin());