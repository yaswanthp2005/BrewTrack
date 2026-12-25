-- BrewTrack notifications & cleaning automation
-- Run after brewtrack-schema.sql, cleaning-management.sql, maintenance-issues.sql (if used).
--
-- Supabase: enable pg_cron (Database → Extensions) and Realtime for `notifications` if desired.
-- This patch schedules an hourly job via pg_cron when the extension is available.

-- -----------------------------------------------------------------------------
-- Types & notification columns
-- -----------------------------------------------------------------------------

DO $$ BEGIN
  CREATE TYPE public.cleaning_interval_preset AS ENUM ('daily', 'weekly', 'monthly', 'custom');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE public.cleaning_task_status AS ENUM ('pending', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'cleaning_overdue';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'issue_reported';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'machine_unavailable';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'maintenance_assigned';
ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'maintenance_completed';

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS dedupe_key text,
  ADD COLUMN IF NOT EXISTS link_path text;

CREATE UNIQUE INDEX IF NOT EXISTS notifications_user_dedupe_uidx
  ON public.notifications (user_id, dedupe_key)
  WHERE dedupe_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS notifications_user_type_created_idx
  ON public.notifications (user_id, type, created_at DESC);

-- -----------------------------------------------------------------------------
-- Model & machine schedule configuration
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.machine_model_cleaning_defaults (
  machine_model_id uuid NOT NULL REFERENCES public.machine_models (id) ON DELETE CASCADE,
  cleaning_type public.cleaning_type NOT NULL,
  interval_preset public.cleaning_interval_preset NOT NULL DEFAULT 'custom',
  interval_days integer NOT NULL CHECK (interval_days > 0),
  reminder_days_before integer NOT NULL DEFAULT 1 CHECK (reminder_days_before >= 0),
  is_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (machine_model_id, cleaning_type)
);

CREATE TRIGGER machine_model_cleaning_defaults_set_updated_at
  BEFORE UPDATE ON public.machine_model_cleaning_defaults
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.machine_cleaning_schedules
  ADD COLUMN IF NOT EXISTS interval_preset public.cleaning_interval_preset NOT NULL DEFAULT 'custom',
  ADD COLUMN IF NOT EXISTS assigned_staff_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS reminder_days_before integer NOT NULL DEFAULT 1 CHECK (reminder_days_before >= 0);

CREATE INDEX IF NOT EXISTS machine_cleaning_schedules_due_idx
  ON public.machine_cleaning_schedules (next_due_at)
  WHERE next_due_at IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.cleaning_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid NOT NULL REFERENCES public.machines (id) ON DELETE CASCADE,
  cleaning_type public.cleaning_type NOT NULL,
  due_at timestamptz NOT NULL,
  status public.cleaning_task_status NOT NULL DEFAULT 'pending',
  dedupe_key text NOT NULL UNIQUE,
  cleaning_log_id uuid REFERENCES public.cleaning_logs (id) ON DELETE SET NULL,
  assigned_staff_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS cleaning_tasks_machine_due_idx
  ON public.cleaning_tasks (machine_id, due_at DESC);
CREATE INDEX IF NOT EXISTS cleaning_tasks_pending_due_idx
  ON public.cleaning_tasks (due_at)
  WHERE status = 'pending';

ALTER TABLE public.machine_model_cleaning_defaults ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cleaning_tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY machine_model_cleaning_defaults_select ON public.machine_model_cleaning_defaults
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY machine_model_cleaning_defaults_admin ON public.machine_model_cleaning_defaults
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY cleaning_tasks_select ON public.cleaning_tasks
  FOR SELECT TO authenticated USING (public.is_active_user());

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.interval_days_for_preset(
  p_preset public.cleaning_interval_preset,
  p_interval_days integer
)
RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_preset
    WHEN 'daily'::public.cleaning_interval_preset THEN 1
    WHEN 'weekly'::public.cleaning_interval_preset THEN 7
    WHEN 'monthly'::public.cleaning_interval_preset THEN 30
    ELSE GREATEST(COALESCE(p_interval_days, 7), 1)
  END;
$$;

CREATE OR REPLACE FUNCTION public.enqueue_notification(
  p_user_id uuid,
  p_type public.notification_type,
  p_title text,
  p_message text DEFAULT NULL,
  p_reference_id uuid DEFAULT NULL,
  p_dedupe_key text DEFAULT NULL,
  p_link_path text DEFAULT NULL
)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id uuid;
BEGIN
  IF p_user_id IS NULL THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id AND is_active = true) THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.notifications (
    user_id, type, title, message, reference_id, dedupe_key, link_path
  ) VALUES (
    p_user_id, p_type, p_title, p_message, p_reference_id, p_dedupe_key, p_link_path
  )
  ON CONFLICT (user_id, dedupe_key) DO NOTHING
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.enqueue_notification(uuid, public.notification_type, text, text, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.enqueue_notification(uuid, public.notification_type, text, text, uuid, text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.notify_role(
  p_role public.user_role,
  p_type public.notification_type,
  p_title text,
  p_message text,
  p_reference_id uuid,
  p_dedupe_key text,
  p_link_path text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  u uuid;
BEGIN
  FOR u IN SELECT id FROM public.profiles WHERE role = p_role AND is_active = true LOOP
    PERFORM public.enqueue_notification(u, p_type, p_title, p_message, p_reference_id, p_dedupe_key, p_link_path);
  END LOOP;
END;
$$;
REVOKE ALL ON FUNCTION public.notify_role(public.user_role, public.notification_type, text, text, uuid, text, text) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.model_default_interval_days(
  p_model_id uuid,
  p_type public.cleaning_type
)
RETURNS integer LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_days integer;
BEGIN
  SELECT public.interval_days_for_preset(d.interval_preset, d.interval_days)
  INTO v_days
  FROM public.machine_model_cleaning_defaults d
  WHERE d.machine_model_id = p_model_id
    AND d.cleaning_type = p_type
    AND d.is_enabled = true;

  IF v_days IS NULL THEN
    RETURN public.default_interval_for_cleaning_type(p_type);
  END IF;
  RETURN v_days;
END;
$$;

CREATE OR REPLACE FUNCTION public.ensure_machine_cleaning_schedules(p_machine_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t public.cleaning_type;
  v_model_id uuid;
  v_days integer;
  v_preset public.cleaning_interval_preset;
BEGIN
  SELECT model_id INTO v_model_id FROM public.machines WHERE id = p_machine_id;
  IF NOT FOUND THEN RETURN; END IF;

  FOREACH t IN ARRAY enum_range(NULL::public.cleaning_type) LOOP
    SELECT public.interval_days_for_preset(d.interval_preset, d.interval_days), d.interval_preset
    INTO v_days, v_preset
    FROM public.machine_model_cleaning_defaults d
    WHERE d.machine_model_id = v_model_id AND d.cleaning_type = t AND d.is_enabled = true;

    IF v_days IS NULL THEN
      v_days := public.default_interval_for_cleaning_type(t);
      v_preset := CASE
        WHEN v_days = 1 THEN 'daily'::public.cleaning_interval_preset
        WHEN v_days = 7 THEN 'weekly'::public.cleaning_interval_preset
        WHEN v_days >= 28 THEN 'monthly'::public.cleaning_interval_preset
        ELSE 'custom'::public.cleaning_interval_preset
      END;
    END IF;

    INSERT INTO public.machine_cleaning_schedules (
      machine_id, cleaning_type, interval_days, interval_preset
    ) VALUES (p_machine_id, t, v_days, v_preset)
  ON CONFLICT (machine_id, cleaning_type) DO NOTHING;
  END LOOP;
END;
$$;

-- -----------------------------------------------------------------------------
-- Admin schedule APIs
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.admin_save_model_cleaning_default(
  p_model_id uuid,
  p_cleaning_type public.cleaning_type,
  p_preset public.cleaning_interval_preset,
  p_interval_days integer DEFAULT NULL,
  p_reminder_days_before integer DEFAULT 1,
  p_is_enabled boolean DEFAULT true
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_days integer;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  v_days := public.interval_days_for_preset(p_preset, p_interval_days);

  INSERT INTO public.machine_model_cleaning_defaults (
    machine_model_id, cleaning_type, interval_preset, interval_days,
    reminder_days_before, is_enabled
  ) VALUES (
    p_model_id, p_cleaning_type, p_preset, v_days, COALESCE(p_reminder_days_before, 1), COALESCE(p_is_enabled, true)
  )
  ON CONFLICT (machine_model_id, cleaning_type) DO UPDATE SET
    interval_preset = EXCLUDED.interval_preset,
    interval_days = EXCLUDED.interval_days,
    reminder_days_before = EXCLUDED.reminder_days_before,
    is_enabled = EXCLUDED.is_enabled,
    updated_at = now();
END;
$$;
GRANT EXECUTE ON FUNCTION public.admin_save_model_cleaning_default(uuid, public.cleaning_type, public.cleaning_interval_preset, integer, integer, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_save_machine_cleaning_schedule(
  p_machine_id uuid,
  p_cleaning_type public.cleaning_type,
  p_preset public.cleaning_interval_preset,
  p_interval_days integer DEFAULT NULL,
  p_next_due_at timestamptz DEFAULT NULL,
  p_assigned_staff_id uuid DEFAULT NULL,
  p_reminder_days_before integer DEFAULT 1
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_days integer;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  v_days := public.interval_days_for_preset(p_preset, p_interval_days);

  INSERT INTO public.machine_cleaning_schedules (
    machine_id, cleaning_type, interval_days, interval_preset,
    next_due_at, assigned_staff_id, reminder_days_before
  ) VALUES (
    p_machine_id, p_cleaning_type, v_days, p_preset,
    p_next_due_at, p_assigned_staff_id, COALESCE(p_reminder_days_before, 1)
  )
  ON CONFLICT (machine_id, cleaning_type) DO UPDATE SET
    interval_days = EXCLUDED.interval_days,
    interval_preset = EXCLUDED.interval_preset,
    next_due_at = COALESCE(EXCLUDED.next_due_at, machine_cleaning_schedules.next_due_at),
    assigned_staff_id = EXCLUDED.assigned_staff_id,
    reminder_days_before = EXCLUDED.reminder_days_before,
    updated_at = now();

  PERFORM public.sync_machine_cleaning_summary(p_machine_id);
END;
$$;
GRANT EXECUTE ON FUNCTION public.admin_save_machine_cleaning_schedule(uuid, public.cleaning_type, public.cleaning_interval_preset, integer, timestamptz, uuid, integer) TO authenticated;

-- -----------------------------------------------------------------------------
-- Complete cleaning log: mark generated tasks completed
-- -----------------------------------------------------------------------------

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
    v_interval := public.model_default_interval_days(v_model_id, p_cleaning_type);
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

  UPDATE public.cleaning_tasks
  SET status = 'completed'::public.cleaning_task_status,
      cleaning_log_id = v_log_id,
      completed_at = now()
  WHERE machine_id = p_machine_id
    AND cleaning_type = p_cleaning_type
    AND status = 'pending'::public.cleaning_task_status
    AND due_at <= p_cleaned_at + interval '1 day';

  PERFORM public.sync_machine_cleaning_summary(p_machine_id);
  RETURN v_log_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- Scheduled jobs (idempotent)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.process_cleaning_schedules()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r record;
  v_task_key text;
  v_machine_label text;
  v_link text;
  v_notify_key text;
  v_target uuid;
BEGIN
  FOR r IN
    SELECT s.*, m.name AS machine_name, m.machine_code, m.status AS machine_status
    FROM public.machine_cleaning_schedules s
    INNER JOIN public.machines m ON m.id = s.machine_id
    WHERE m.status = 'operational'::public.machine_status
      AND s.next_due_at IS NOT NULL
  LOOP
    v_machine_label := r.machine_name || ' (' || r.machine_code || ')';
    v_link := '/machines/' || r.machine_id::text || '/clean';
    v_task_key := r.machine_id::text || ':' || r.cleaning_type::text || ':'
      || to_char(r.next_due_at AT TIME ZONE 'UTC', 'YYYY-MM-DD');

    INSERT INTO public.cleaning_tasks (
      machine_id, cleaning_type, due_at, dedupe_key, assigned_staff_id
    ) VALUES (
      r.machine_id, r.cleaning_type, r.next_due_at, v_task_key, r.assigned_staff_id
    )
    ON CONFLICT (dedupe_key) DO NOTHING;

    IF r.next_due_at::date = (current_date + r.reminder_days_before) THEN
      v_notify_key := 'cleaning-due:' || v_task_key;
      IF r.assigned_staff_id IS NOT NULL THEN
        PERFORM public.enqueue_notification(
          r.assigned_staff_id,
          'cleaning_due'::public.notification_type,
          'Cleaning due soon',
          v_machine_label || ' — ' || r.cleaning_type::text || ' cleaning due '
            || to_char(r.next_due_at, 'Mon DD'),
          r.machine_id,
          v_notify_key,
          v_link
        );
      ELSE
        PERFORM public.notify_role(
          'cleaning_staff'::public.user_role,
          'cleaning_due'::public.notification_type,
          'Cleaning due soon',
          v_machine_label || ' — ' || r.cleaning_type::text || ' cleaning due '
            || to_char(r.next_due_at, 'Mon DD'),
          r.machine_id,
          v_notify_key,
          v_link
        );
      END IF;
    END IF;

    IF r.next_due_at < now() THEN
      v_notify_key := 'cleaning-overdue:' || v_task_key || ':' || current_date::text;
      v_target := r.assigned_staff_id;
      IF v_target IS NULL THEN
        FOR v_target IN SELECT id FROM public.profiles WHERE role = 'cleaning_staff' AND is_active = true LOOP
          PERFORM public.enqueue_notification(
            v_target,
            'cleaning_overdue'::public.notification_type,
            'Cleaning overdue',
            v_machine_label || ' — ' || r.cleaning_type::text || ' is overdue',
            r.machine_id,
            v_notify_key || ':' || v_target::text,
            v_link
          );
        END LOOP;
      ELSE
        PERFORM public.enqueue_notification(
          v_target,
          'cleaning_overdue'::public.notification_type,
          'Cleaning overdue',
          v_machine_label || ' — ' || r.cleaning_type::text || ' is overdue',
          r.machine_id,
          v_notify_key,
          v_link
        );
      END IF;
    END IF;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.process_maintenance_reminders()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t record;
  v_key text;
  v_link text;
  v_label text;
BEGIN
  FOR t IN
    SELECT mt.*, m.name AS machine_name, m.machine_code
    FROM public.maintenance_tasks mt
    INNER JOIN public.machines m ON m.id = mt.machine_id
    WHERE mt.status IN ('pending'::public.maintenance_task_status, 'in_progress'::public.maintenance_task_status)
      AND mt.due_date IS NOT NULL
      AND mt.due_date < current_date
  LOOP
    v_label := t.title || ' — ' || t.machine_name;
    v_link := '/maintenance';
    v_key := 'maintenance-overdue:' || t.id::text || ':' || current_date::text;
    IF t.assigned_to IS NOT NULL THEN
      PERFORM public.enqueue_notification(
        t.assigned_to,
        'maintenance_due'::public.notification_type,
        'Maintenance overdue',
        v_label,
        t.id,
        v_key,
        v_link
      );
    END IF;
    PERFORM public.notify_role(
      'admin'::public.user_role,
      'maintenance_due'::public.notification_type,
      'Maintenance overdue',
      v_label,
      t.id,
      v_key || ':admin',
      v_link
    );
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.run_scheduled_brewtrack_jobs()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.process_cleaning_schedules();
  PERFORM public.process_maintenance_reminders();
END;
$$;
REVOKE ALL ON FUNCTION public.run_scheduled_brewtrack_jobs() FROM PUBLIC;

-- pg_cron (no-op if extension missing)
DO $cron$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'brewtrack-scheduled-jobs';
    PERFORM cron.schedule(
      'brewtrack-scheduled-jobs',
      '0 * * * *',
      $$SELECT public.run_scheduled_brewtrack_jobs();$$
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron schedule skipped: %', SQLERRM;
END;
$cron$;

-- -----------------------------------------------------------------------------
-- Event-driven notifications
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.notify_on_issue_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_machine_name text;
  v_link text;
BEGIN
  SELECT m.name INTO v_machine_name FROM public.machines m WHERE m.id = NEW.machine_id;
  v_link := '/issues/' || NEW.id::text;

  IF TG_OP = 'INSERT' THEN
    PERFORM public.notify_role(
      'admin'::public.user_role,
      'issue_reported'::public.notification_type,
      'Issue reported',
      COALESCE(v_machine_name, 'Machine') || ': ' || NEW.title,
      NEW.id,
      'issue-reported:' || NEW.id::text,
      v_link
    );
    PERFORM public.notify_role(
      'technician'::public.user_role,
      'issue_reported'::public.notification_type,
      'Issue reported',
      COALESCE(v_machine_name, 'Machine') || ': ' || NEW.title,
      NEW.id,
      'issue-reported:tech:' || NEW.id::text,
      v_link
    );
  END IF;

  IF TG_OP = 'UPDATE' AND OLD.assigned_to IS DISTINCT FROM NEW.assigned_to AND NEW.assigned_to IS NOT NULL THEN
    PERFORM public.enqueue_notification(
      NEW.assigned_to,
      'issue_assigned'::public.notification_type,
      'Issue assigned to you',
      NEW.title,
      NEW.id,
      'issue-assigned:' || NEW.id::text || ':' || NEW.assigned_to::text,
      v_link
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS issues_notify_users ON public.issues;
CREATE TRIGGER issues_notify_users
  AFTER INSERT OR UPDATE OF assigned_to ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_issue_change();

CREATE OR REPLACE FUNCTION public.notify_on_maintenance_task_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_link text := '/maintenance';
BEGIN
  IF NEW.assigned_to IS NOT NULL AND (TG_OP = 'INSERT' OR OLD.assigned_to IS DISTINCT FROM NEW.assigned_to) THEN
    PERFORM public.enqueue_notification(
      NEW.assigned_to,
      'maintenance_assigned'::public.notification_type,
      'Maintenance task assigned',
      NEW.title,
      NEW.id,
      'maint-assigned:' || NEW.id::text || ':' || NEW.assigned_to::text,
      v_link
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS maintenance_tasks_notify ON public.maintenance_tasks;
CREATE TRIGGER maintenance_tasks_notify
  AFTER INSERT OR UPDATE OF assigned_to ON public.maintenance_tasks
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_maintenance_task_change();

CREATE OR REPLACE FUNCTION public.notify_on_maintenance_record()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_name text;
  v_link text;
BEGIN
  SELECT name INTO v_name FROM public.machines WHERE id = NEW.machine_id;
  v_link := '/machines/' || NEW.machine_id::text;
  PERFORM public.notify_role(
    'admin'::public.user_role,
    'maintenance_completed'::public.notification_type,
    'Maintenance completed',
    COALESCE(v_name, 'Machine') || ': ' || NEW.service_type,
    NEW.id,
    'maint-done:' || NEW.id::text,
    v_link
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS maintenance_records_notify ON public.maintenance_records;
CREATE TRIGGER maintenance_records_notify
  AFTER INSERT ON public.maintenance_records
  FOR EACH ROW EXECUTE FUNCTION public.notify_on_maintenance_record();

CREATE OR REPLACE FUNCTION public.set_machine_operational_status(
  p_machine_id uuid,
  p_status public.machine_status,
  p_note text DEFAULT NULL,
  p_issue_id uuid DEFAULT NULL,
  p_maintenance_task_id uuid DEFAULT NULL
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_prev public.machine_status;
  v_user uuid := auth.uid();
  v_name text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT (public.is_admin() OR public.is_technician()) THEN
    RAISE EXCEPTION 'Not authorized to change machine status';
  END IF;

  SELECT status INTO v_prev FROM public.machines WHERE id = p_machine_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Machine not found'; END IF;
  IF v_prev = p_status THEN RETURN; END IF;

  SELECT name INTO v_name FROM public.machines WHERE id = p_machine_id;

  UPDATE public.machines SET status = p_status, updated_at = now() WHERE id = p_machine_id;

  INSERT INTO public.machine_status_events (
    machine_id, previous_status, new_status, note, changed_by, issue_id, maintenance_task_id
  ) VALUES (
    p_machine_id, v_prev, p_status, p_note, v_user, p_issue_id, p_maintenance_task_id
  );

  IF p_status = 'under_maintenance'::public.machine_status AND v_prev = 'operational'::public.machine_status THEN
    INSERT INTO public.machine_downtime_events (machine_id, reason, issue_id, maintenance_task_id, started_by)
    VALUES (
      p_machine_id,
      COALESCE(p_note, 'Machine marked under maintenance'),
      p_issue_id,
      p_maintenance_task_id,
      v_user
    );

    PERFORM public.notify_role(
      'admin'::public.user_role,
      'machine_unavailable'::public.notification_type,
      'Machine unavailable',
      COALESCE(v_name, 'Machine') || ' is under maintenance',
      p_machine_id,
      'machine-down:' || p_machine_id::text || ':' || extract(epoch from now())::bigint::text,
      '/machines/' || p_machine_id::text
    );
  ELSIF p_status = 'operational'::public.machine_status AND v_prev <> 'operational'::public.machine_status THEN
    UPDATE public.machine_downtime_events
    SET ended_at = now(), ended_by = v_user
    WHERE machine_id = p_machine_id AND ended_at IS NULL;
  END IF;
END;
$$;

-- Seed model defaults for existing models
INSERT INTO public.machine_model_cleaning_defaults (
  machine_model_id, cleaning_type, interval_preset, interval_days, reminder_days_before
)
SELECT mm.id, t.cleaning_type, t.preset, t.days, 1
FROM public.machine_models mm
CROSS JOIN (
  VALUES
    ('routine'::public.cleaning_type, 'daily'::public.cleaning_interval_preset, 1),
    ('sanitation'::public.cleaning_type, 'daily'::public.cleaning_interval_preset, 1),
    ('deep'::public.cleaning_type, 'weekly'::public.cleaning_interval_preset, 7),
    ('descale'::public.cleaning_type, 'monthly'::public.cleaning_interval_preset, 30),
    ('other'::public.cleaning_type, 'custom'::public.cleaning_interval_preset, 14)
) AS t(cleaning_type, preset, days)
ON CONFLICT (machine_model_id, cleaning_type) DO NOTHING;