-- BrewTrack maintenance & issues: activity, downtime, extended records, storage, RPCs.
-- Run after brewtrack-schema.sql (and cleaning-management.sql if used).

ALTER TABLE public.issues
  ADD COLUMN IF NOT EXISTS reported_at timestamptz NOT NULL DEFAULT now();

ALTER TABLE public.maintenance_records
  ADD COLUMN IF NOT EXISTS parts_replaced text,
  ADD COLUMN IF NOT EXISTS service_provider text;

CREATE TABLE IF NOT EXISTS public.issue_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES public.issues (id) ON DELETE CASCADE,
  actor_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  activity_type text NOT NULL,
  message text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS issue_activities_issue_created_idx
  ON public.issue_activities (issue_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.machine_status_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid NOT NULL REFERENCES public.machines (id) ON DELETE CASCADE,
  previous_status public.machine_status,
  new_status public.machine_status NOT NULL,
  note text,
  changed_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  issue_id uuid REFERENCES public.issues (id) ON DELETE SET NULL,
  maintenance_task_id uuid REFERENCES public.maintenance_tasks (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS machine_status_events_machine_idx
  ON public.machine_status_events (machine_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.machine_downtime_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid NOT NULL REFERENCES public.machines (id) ON DELETE CASCADE,
  started_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz,
  reason text NOT NULL,
  issue_id uuid REFERENCES public.issues (id) ON DELETE SET NULL,
  maintenance_task_id uuid REFERENCES public.maintenance_tasks (id) ON DELETE SET NULL,
  started_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  ended_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT machine_downtime_ended_after_start CHECK (
    ended_at IS NULL OR ended_at >= started_at
  )
);
CREATE INDEX IF NOT EXISTS machine_downtime_machine_idx
  ON public.machine_downtime_events (machine_id, started_at DESC);
CREATE INDEX IF NOT EXISTS machine_downtime_open_idx
  ON public.machine_downtime_events (machine_id) WHERE ended_at IS NULL;

ALTER TABLE public.issue_activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_status_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_downtime_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY issue_activities_select ON public.issue_activities
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY issue_activities_insert ON public.issue_activities
  FOR INSERT TO authenticated WITH CHECK (public.is_active_user());

CREATE POLICY machine_status_events_select ON public.machine_status_events
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY machine_status_events_admin_insert ON public.machine_status_events
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());

CREATE POLICY machine_downtime_select ON public.machine_downtime_events
  FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY machine_downtime_admin_write ON public.machine_downtime_events
  FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE OR REPLACE FUNCTION public.log_issue_activity(
  p_issue_id uuid,
  p_type text,
  p_message text DEFAULT NULL,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.issue_activities (issue_id, actor_id, activity_type, message, metadata)
  VALUES (p_issue_id, auth.uid(), p_type, p_message, COALESCE(p_metadata, '{}'::jsonb));
END;
$$;
GRANT EXECUTE ON FUNCTION public.log_issue_activity(uuid, text, text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.issue_activity_on_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.log_issue_activity(
      NEW.id,
      'reported',
      'Issue reported',
      jsonb_build_object('status', NEW.status, 'priority', NEW.priority)
    );
    RETURN NEW;
  END IF;

  IF OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.log_issue_activity(
      NEW.id,
      'status_change',
      format('Status changed to %s', NEW.status),
      jsonb_build_object('from', OLD.status, 'to', NEW.status)
    );
  END IF;

  IF OLD.assigned_to IS DISTINCT FROM NEW.assigned_to THEN
    PERFORM public.log_issue_activity(
      NEW.id,
      'assignment',
      'Assignee updated',
      jsonb_build_object('from', OLD.assigned_to, 'to', NEW.assigned_to)
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS issues_log_activity ON public.issues;
CREATE TRIGGER issues_log_activity
  AFTER INSERT OR UPDATE ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.issue_activity_on_change();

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
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF NOT (public.is_admin() OR public.is_technician()) THEN
    RAISE EXCEPTION 'Not authorized to change machine status';
  END IF;

  SELECT status INTO v_prev FROM public.machines WHERE id = p_machine_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Machine not found'; END IF;
  IF v_prev = p_status THEN RETURN; END IF;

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
  ELSIF p_status = 'operational'::public.machine_status AND v_prev <> 'operational'::public.machine_status THEN
    UPDATE public.machine_downtime_events
    SET ended_at = now(), ended_by = v_user
    WHERE machine_id = p_machine_id AND ended_at IS NULL;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.set_machine_operational_status(uuid, public.machine_status, text, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_machine_operational_status(uuid, public.machine_status, text, uuid, uuid) TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'issue-photos',
  'issue-photos',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'maintenance-photos',
  'maintenance-photos',
  false,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY issue_photos_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'issue-photos' AND public.is_active_user());
CREATE POLICY issue_photos_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'issue-photos' AND public.is_active_user());

CREATE POLICY maintenance_photos_select ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'maintenance-photos' AND public.is_active_user());
CREATE POLICY maintenance_photos_insert ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'maintenance-photos'
    AND public.is_active_user()
    AND (public.is_technician() OR public.is_admin())
  );

-- Technicians may create maintenance tasks when assigned? Admin creates — keep existing RLS.

CREATE POLICY maintenance_tasks_technician_insert ON public.maintenance_tasks
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());