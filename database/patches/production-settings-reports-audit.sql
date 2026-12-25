-- BrewTrack: audit log, notification preferences, app settings, report indexes.
-- Run in Supabase SQL Editor after all prior patches.

CREATE TYPE public.audit_action AS ENUM (
  'machine_created',
  'machine_updated',
  'machine_location_changed',
  'machine_status_changed',
  'cleaning_log_created',
  'maintenance_record_created',
  'issue_assigned',
  'issue_resolved',
  'user_updated',
  'role_changed'
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  actor_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  action public.audit_action NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  summary text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx
  ON public.audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_action_idx
  ON public.audit_logs (action, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_entity_idx
  ON public.audit_logs (entity_type, entity_id);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY audit_logs_admin_select ON public.audit_logs
  FOR SELECT TO authenticated USING (public.is_admin());

-- No INSERT/UPDATE/DELETE policies for authenticated — rows are written only by triggers.

CREATE OR REPLACE FUNCTION public.write_audit_log(
  p_action public.audit_action,
  p_entity_type text,
  p_entity_id uuid,
  p_summary text,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.audit_logs (actor_id, action, entity_type, entity_id, summary, metadata)
  VALUES (auth.uid(), p_action, p_entity_type, p_entity_id, p_summary, COALESCE(p_metadata, '{}'::jsonb));
END;
$$;
REVOKE ALL ON FUNCTION public.write_audit_log(public.audit_action, text, uuid, text, jsonb) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.audit_machines_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_summary text;
  v_meta jsonb;
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM public.write_audit_log(
      'machine_created',
      'machine',
      NEW.id,
      format('Machine "%s" (%s) created', NEW.name, NEW.machine_code),
      jsonb_build_object('machine_code', NEW.machine_code, 'name', NEW.name)
    );
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
  IF OLD.location_id IS DISTINCT FROM NEW.location_id THEN
    PERFORM public.write_audit_log(
      'machine_location_changed',
      'machine',
      NEW.id,
      format('Machine "%s" moved to a new location', NEW.name),
      jsonb_build_object('from_location_id', OLD.location_id, 'to_location_id', NEW.location_id)
    );
  END IF;
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.write_audit_log(
      'machine_status_changed',
      'machine',
      NEW.id,
      format('Machine "%s" status: %s → %s', NEW.name, OLD.status, NEW.status),
      jsonb_build_object('from_status', OLD.status, 'to_status', NEW.status)
    );
  END IF;
  IF (OLD.name IS DISTINCT FROM NEW.name)
     OR (OLD.model_id IS DISTINCT FROM NEW.model_id)
     OR (OLD.serial_number IS DISTINCT FROM NEW.serial_number)
     OR (OLD.notes IS DISTINCT FROM NEW.notes)
     OR (OLD.location_id IS NOT DISTINCT FROM NEW.location_id AND OLD.status IS NOT DISTINCT FROM NEW.status) THEN
    IF NOT (OLD.location_id IS DISTINCT FROM NEW.location_id OR OLD.status IS DISTINCT FROM NEW.status) THEN
      PERFORM public.write_audit_log(
        'machine_updated',
        'machine',
        NEW.id,
        format('Machine "%s" updated', NEW.name),
        jsonb_build_object('machine_code', NEW.machine_code)
      );
    END IF;
  END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS machines_audit ON public.machines;
CREATE TRIGGER machines_audit
  AFTER INSERT OR UPDATE ON public.machines
  FOR EACH ROW EXECUTE FUNCTION public.audit_machines_changes();

CREATE OR REPLACE FUNCTION public.audit_cleaning_log_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.write_audit_log(
    'cleaning_log_created',
    'cleaning_log',
    NEW.id,
    format('Cleaning log (%s) recorded', NEW.cleaning_type),
    jsonb_build_object('machine_id', NEW.machine_id, 'cleaning_type', NEW.cleaning_type)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS cleaning_logs_audit ON public.cleaning_logs;
CREATE TRIGGER cleaning_logs_audit
  AFTER INSERT ON public.cleaning_logs
  FOR EACH ROW EXECUTE FUNCTION public.audit_cleaning_log_insert();

CREATE OR REPLACE FUNCTION public.audit_maintenance_record_insert()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.write_audit_log(
    'maintenance_record_created',
    'maintenance_record',
    NEW.id,
    format('Maintenance record: %s', NEW.service_type),
    jsonb_build_object('machine_id', NEW.machine_id)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS maintenance_records_audit ON public.maintenance_records;
CREATE TRIGGER maintenance_records_audit
  AFTER INSERT ON public.maintenance_records
  FOR EACH ROW EXECUTE FUNCTION public.audit_maintenance_record_insert();

CREATE OR REPLACE FUNCTION public.audit_issues_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.assigned_to IS DISTINCT FROM NEW.assigned_to AND NEW.assigned_to IS NOT NULL THEN
      PERFORM public.write_audit_log(
        'issue_assigned',
        'issue',
        NEW.id,
        format('Issue "%s" assigned', NEW.title),
        jsonb_build_object('assigned_to', NEW.assigned_to)
      );
    END IF;
    IF OLD.status IS DISTINCT FROM NEW.status
       AND NEW.status IN ('resolved'::public.issue_status, 'closed'::public.issue_status) THEN
      PERFORM public.write_audit_log(
        'issue_resolved',
        'issue',
        NEW.id,
        format('Issue "%s" %s', NEW.title, NEW.status),
        jsonb_build_object('status', NEW.status)
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS issues_audit ON public.issues;
CREATE TRIGGER issues_audit
  AFTER UPDATE ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.audit_issues_changes();

CREATE OR REPLACE FUNCTION public.audit_profiles_changes()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF OLD.role IS DISTINCT FROM NEW.role THEN
      PERFORM public.write_audit_log(
        'role_changed',
        'profile',
        NEW.id,
        format('Role changed for %s: %s → %s', NEW.email, OLD.role, NEW.role),
        jsonb_build_object('email', NEW.email, 'from_role', OLD.role, 'to_role', NEW.role)
      );
    ELSIF OLD.is_active IS DISTINCT FROM NEW.is_active
       OR OLD.full_name IS DISTINCT FROM NEW.full_name
       OR OLD.email IS DISTINCT FROM NEW.email THEN
      PERFORM public.write_audit_log(
        'user_updated',
        'profile',
        NEW.id,
        format('User profile updated: %s', NEW.email),
        jsonb_build_object('is_active', NEW.is_active)
      );
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_audit ON public.profiles;
CREATE TRIGGER profiles_audit
  AFTER UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_profiles_changes();

-- Notification preferences (per user, per notification type)
CREATE TABLE IF NOT EXISTS public.notification_preferences (
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  notification_type public.notification_type NOT NULL,
  in_app_enabled boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, notification_type)
);

CREATE TRIGGER notification_preferences_set_updated_at
  BEFORE UPDATE ON public.notification_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY notification_preferences_select_own ON public.notification_preferences
  FOR SELECT TO authenticated USING (user_id = auth.uid() AND public.is_active_user());

CREATE POLICY notification_preferences_write_own ON public.notification_preferences
  FOR ALL TO authenticated
  USING (user_id = auth.uid() AND public.is_active_user())
  WITH CHECK (user_id = auth.uid() AND public.is_active_user());

-- Application settings (single org row)
CREATE TABLE IF NOT EXISTS public.app_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  organization_name text NOT NULL DEFAULT 'BrewTrack',
  support_email text,
  default_timezone text NOT NULL DEFAULT 'UTC',
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles (id) ON DELETE SET NULL
);

INSERT INTO public.app_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

CREATE TRIGGER app_settings_set_updated_at
  BEFORE UPDATE ON public.app_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY app_settings_select ON public.app_settings
  FOR SELECT TO authenticated USING (public.is_active_user());

CREATE POLICY app_settings_admin_write ON public.app_settings
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Report-oriented indexes
CREATE INDEX IF NOT EXISTS cleaning_logs_cleaned_at_idx
  ON public.cleaning_logs (cleaned_at DESC);
CREATE INDEX IF NOT EXISTS issues_created_at_idx
  ON public.issues (created_at DESC);
CREATE INDEX IF NOT EXISTS maintenance_records_serviced_at_idx
  ON public.maintenance_records (serviced_at DESC);
CREATE INDEX IF NOT EXISTS machine_downtime_events_started_idx
  ON public.machine_downtime_events (started_at DESC)
  WHERE ended_at IS NULL OR ended_at IS NOT NULL;