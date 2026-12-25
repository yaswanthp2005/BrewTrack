-- =============================================================================
-- BrewTrack — full database schema (paste into Supabase SQL Editor)
-- =============================================================================
-- Dashboard → SQL Editor → New query → paste → Run
-- Keys: Settings → API Keys → Project URL + publishable (sb_publishable_...) key
-- Auth (dashboard): Authentication → Providers → disable public sign-up; invite
--   users via Authentication → Users → Invite user (admins assign role in profiles).
-- App redirect URL: Site URL / Redirect URLs must include your app origin and
--   /update-password for password reset links.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE public.user_role AS ENUM (
  'admin', 'cleaning_staff', 'technician', 'employee'
);
CREATE TYPE public.machine_status AS ENUM (
  'operational', 'under_maintenance', 'inactive'
);
CREATE TYPE public.cleaning_type AS ENUM (
  'routine', 'deep', 'descale', 'sanitation', 'other'
);
CREATE TYPE public.task_priority AS ENUM (
  'low', 'medium', 'high', 'urgent'
);
CREATE TYPE public.maintenance_task_status AS ENUM (
  'pending', 'in_progress', 'completed', 'cancelled'
);
CREATE TYPE public.issue_status AS ENUM (
  'open', 'acknowledged', 'in_progress', 'resolved', 'closed'
);
CREATE TYPE public.notification_type AS ENUM (
  'cleaning_due', 'maintenance_due', 'issue_assigned', 'issue_update', 'general'
);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name text,
  email text NOT NULL,
  role public.user_role NOT NULL DEFAULT 'employee',
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_email_lowercase CHECK (email = lower(email))
);
CREATE UNIQUE INDEX profiles_email_idx ON public.profiles (lower(email));
CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS public.user_role LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = true;
$$;
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.get_my_role() = 'admin'::public.user_role;
$$;
CREATE OR REPLACE FUNCTION public.is_cleaning_staff()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.get_my_role() = 'cleaning_staff'::public.user_role;
$$;
CREATE OR REPLACE FUNCTION public.is_technician()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.get_my_role() = 'technician'::public.user_role;
$$;
CREATE OR REPLACE FUNCTION public.is_employee()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.get_my_role() = 'employee'::public.user_role;
$$;
CREATE OR REPLACE FUNCTION public.is_active_user()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_active = true);
$$;
REVOKE ALL ON FUNCTION public.get_my_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_my_role() TO authenticated;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
REVOKE ALL ON FUNCTION public.is_cleaning_staff() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_cleaning_staff() TO authenticated;
REVOKE ALL ON FUNCTION public.is_technician() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_technician() TO authenticated;
REVOKE ALL ON FUNCTION public.is_employee() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_employee() TO authenticated;
REVOKE ALL ON FUNCTION public.is_active_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_active_user() TO authenticated;

CREATE OR REPLACE FUNCTION public.enforce_profile_role_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators may change user roles';
    END IF;
    IF NEW.id = auth.uid()
       AND NEW.role = 'admin'::public.user_role
       AND OLD.role IS DISTINCT FROM 'admin'::public.user_role THEN
      RAISE EXCEPTION 'Users cannot grant themselves the administrator role';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER profiles_enforce_role_change
  BEFORE UPDATE OF role ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_role_change();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    lower(NEW.email),
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  city text,
  state text,
  country text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX locations_is_active_idx ON public.locations (is_active) WHERE is_active = true;
CREATE TRIGGER locations_set_updated_at
  BEFORE UPDATE ON public.locations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.machine_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  brand text NOT NULL,
  model_name text NOT NULL,
  description text,
  default_cleaning_interval_days integer NOT NULL DEFAULT 7,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT machine_models_interval_positive CHECK (default_cleaning_interval_days > 0),
  CONSTRAINT machine_models_brand_model_unique UNIQUE (brand, model_name)
);
CREATE TRIGGER machine_models_set_updated_at
  BEFORE UPDATE ON public.machine_models FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.machines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_code text NOT NULL,
  name text NOT NULL,
  model_id uuid NOT NULL REFERENCES public.machine_models (id) ON DELETE RESTRICT,
  location_id uuid NOT NULL REFERENCES public.locations (id) ON DELETE RESTRICT,
  serial_number text,
  installation_date date,
  status public.machine_status NOT NULL DEFAULT 'operational',
  last_cleaned_at timestamptz,
  next_cleaning_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT machines_machine_code_unique UNIQUE (machine_code),
  CONSTRAINT machines_serial_unique UNIQUE (serial_number)
);
CREATE INDEX machines_location_id_idx ON public.machines (location_id);
CREATE INDEX machines_model_id_idx ON public.machines (model_id);
CREATE INDEX machines_status_idx ON public.machines (status);
CREATE INDEX machines_next_cleaning_at_idx ON public.machines (next_cleaning_at);
CREATE INDEX machines_last_cleaned_at_idx ON public.machines (last_cleaned_at DESC);
CREATE TRIGGER machines_set_updated_at
  BEFORE UPDATE ON public.machines FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.cleaning_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_model_id uuid REFERENCES public.machine_models (id) ON DELETE SET NULL,
  cleaning_type public.cleaning_type NOT NULL,
  task_name text NOT NULL,
  display_order integer NOT NULL DEFAULT 0,
  is_required boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cleaning_checklists_display_order_non_negative CHECK (display_order >= 0)
);
CREATE INDEX cleaning_checklists_model_type_idx
  ON public.cleaning_checklists (machine_model_id, cleaning_type, display_order);
CREATE INDEX cleaning_checklists_global_type_idx
  ON public.cleaning_checklists (cleaning_type, display_order) WHERE machine_model_id IS NULL;

CREATE TABLE public.cleaning_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid NOT NULL REFERENCES public.machines (id) ON DELETE RESTRICT,
  performed_by uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  cleaning_type public.cleaning_type NOT NULL,
  cleaned_at timestamptz NOT NULL DEFAULT now(),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cleaning_logs_cleaned_at_not_future CHECK (cleaned_at <= now() + interval '1 minute')
);
CREATE INDEX cleaning_logs_machine_cleaned_idx ON public.cleaning_logs (machine_id, cleaned_at DESC);
CREATE INDEX cleaning_logs_performed_by_idx ON public.cleaning_logs (performed_by);

CREATE TABLE public.cleaning_log_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cleaning_log_id uuid NOT NULL REFERENCES public.cleaning_logs (id) ON DELETE RESTRICT,
  checklist_item_id uuid NOT NULL REFERENCES public.cleaning_checklists (id) ON DELETE RESTRICT,
  is_completed boolean NOT NULL DEFAULT false,
  CONSTRAINT cleaning_log_items_log_checklist_unique UNIQUE (cleaning_log_id, checklist_item_id)
);
CREATE INDEX cleaning_log_items_log_id_idx ON public.cleaning_log_items (cleaning_log_id);

CREATE TABLE public.maintenance_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid NOT NULL REFERENCES public.machines (id) ON DELETE RESTRICT,
  assigned_to uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  due_date date,
  priority public.task_priority NOT NULL DEFAULT 'medium',
  status public.maintenance_task_status NOT NULL DEFAULT 'pending',
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX maintenance_tasks_machine_id_idx ON public.maintenance_tasks (machine_id);
CREATE INDEX maintenance_tasks_assigned_status_idx ON public.maintenance_tasks (assigned_to, status);
CREATE INDEX maintenance_tasks_due_date_idx ON public.maintenance_tasks (due_date);
CREATE TRIGGER maintenance_tasks_set_updated_at
  BEFORE UPDATE ON public.maintenance_tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.sync_maintenance_task_completed_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = 'completed'::public.maintenance_task_status THEN
    NEW.completed_at := COALESCE(NEW.completed_at, now());
  ELSIF TG_OP = 'UPDATE'
    AND OLD.status = 'completed'::public.maintenance_task_status
    AND NEW.status IS DISTINCT FROM 'completed'::public.maintenance_task_status THEN
    NEW.completed_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER maintenance_tasks_sync_completed_at
  BEFORE INSERT OR UPDATE OF status, completed_at ON public.maintenance_tasks
  FOR EACH ROW EXECUTE FUNCTION public.sync_maintenance_task_completed_at();

CREATE TABLE public.maintenance_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid NOT NULL REFERENCES public.machines (id) ON DELETE RESTRICT,
  performed_by uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  maintenance_task_id uuid REFERENCES public.maintenance_tasks (id) ON DELETE SET NULL,
  service_type text NOT NULL,
  description text,
  serviced_at timestamptz NOT NULL DEFAULT now(),
  cost numeric(12, 2),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT maintenance_records_cost_non_negative CHECK (cost IS NULL OR cost >= 0),
  CONSTRAINT maintenance_records_serviced_at_not_future CHECK (serviced_at <= now() + interval '1 minute')
);
CREATE INDEX maintenance_records_machine_serviced_idx ON public.maintenance_records (machine_id, serviced_at DESC);
CREATE INDEX maintenance_records_task_id_idx ON public.maintenance_records (maintenance_task_id);

CREATE TABLE public.issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid NOT NULL REFERENCES public.machines (id) ON DELETE RESTRICT,
  reported_by uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  assigned_to uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  priority public.task_priority NOT NULL DEFAULT 'medium',
  status public.issue_status NOT NULL DEFAULT 'open',
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX issues_machine_id_idx ON public.issues (machine_id);
CREATE INDEX issues_status_idx ON public.issues (status);
CREATE INDEX issues_assigned_to_idx ON public.issues (assigned_to);
CREATE INDEX issues_reported_by_idx ON public.issues (reported_by);
CREATE TRIGGER issues_set_updated_at
  BEFORE UPDATE ON public.issues FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.sync_issue_resolved_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IN ('resolved'::public.issue_status, 'closed'::public.issue_status) THEN
    NEW.resolved_at := COALESCE(NEW.resolved_at, now());
  ELSIF TG_OP = 'UPDATE'
    AND OLD.status IN ('resolved'::public.issue_status, 'closed'::public.issue_status)
    AND NEW.status NOT IN ('resolved'::public.issue_status, 'closed'::public.issue_status) THEN
    NEW.resolved_at := NULL;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER issues_sync_resolved_at
  BEFORE INSERT OR UPDATE OF status, resolved_at ON public.issues
  FOR EACH ROW EXECUTE FUNCTION public.sync_issue_resolved_at();

CREATE TABLE public.attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machine_id uuid NOT NULL REFERENCES public.machines (id) ON DELETE RESTRICT,
  cleaning_log_id uuid REFERENCES public.cleaning_logs (id) ON DELETE RESTRICT,
  maintenance_record_id uuid REFERENCES public.maintenance_records (id) ON DELETE RESTRICT,
  issue_id uuid REFERENCES public.issues (id) ON DELETE RESTRICT,
  uploaded_by uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  file_path text NOT NULL,
  file_name text NOT NULL,
  content_type text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT attachments_single_parent CHECK (
    ((cleaning_log_id IS NOT NULL)::integer
     + (maintenance_record_id IS NOT NULL)::integer
     + (issue_id IS NOT NULL)::integer) <= 1
  )
);
CREATE INDEX attachments_machine_id_idx ON public.attachments (machine_id);
CREATE INDEX attachments_cleaning_log_id_idx ON public.attachments (cleaning_log_id);
CREATE INDEX attachments_issue_id_idx ON public.attachments (issue_id);

CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  title text NOT NULL,
  message text,
  type public.notification_type NOT NULL DEFAULT 'general',
  reference_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_unread_idx ON public.notifications (user_id, created_at DESC) WHERE is_read = false;
CREATE INDEX notifications_user_created_idx ON public.notifications (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.protect_machine_cleaning_fields()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF (OLD.last_cleaned_at IS DISTINCT FROM NEW.last_cleaned_at
      OR OLD.next_cleaning_at IS DISTINCT FROM NEW.next_cleaning_at)
     AND current_setting('app.allow_machine_cleaning_update', true) IS DISTINCT FROM 'true'
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Machine cleaning dates may only change via create_cleaning_log or by an administrator';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER machines_protect_cleaning_fields
  BEFORE UPDATE ON public.machines FOR EACH ROW EXECUTE FUNCTION public.protect_machine_cleaning_fields();

CREATE OR REPLACE FUNCTION public.deny_history_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'Historical % records cannot be updated', TG_TABLE_NAME;
  END IF;
  IF TG_OP = 'DELETE' AND public.is_admin() THEN RETURN OLD; END IF;
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Historical % records cannot be deleted', TG_TABLE_NAME;
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER cleaning_logs_deny_mutation
  BEFORE UPDATE OR DELETE ON public.cleaning_logs FOR EACH ROW EXECUTE FUNCTION public.deny_history_mutation();
CREATE TRIGGER cleaning_log_items_deny_mutation
  BEFORE UPDATE OR DELETE ON public.cleaning_log_items FOR EACH ROW EXECUTE FUNCTION public.deny_history_mutation();
CREATE TRIGGER maintenance_records_deny_mutation
  BEFORE UPDATE OR DELETE ON public.maintenance_records FOR EACH ROW EXECUTE FUNCTION public.deny_history_mutation();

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
  SELECT mm.default_cleaning_interval_days INTO v_interval
  FROM public.machines m
  INNER JOIN public.machine_models mm ON mm.id = m.model_id
  WHERE m.id = p_machine_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Machine not found'; END IF;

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
        AND (cc.machine_model_id IS NULL OR cc.machine_model_id = (
          SELECT model_id FROM public.machines WHERE id = p_machine_id))
    ) THEN
      RAISE EXCEPTION 'Invalid checklist item % for this machine and cleaning type', v_checklist_id;
    END IF;
    INSERT INTO public.cleaning_log_items (cleaning_log_id, checklist_item_id, is_completed)
    VALUES (v_log_id, v_checklist_id, v_completed);
  END LOOP;

  PERFORM set_config('app.allow_machine_cleaning_update', 'true', true);
  UPDATE public.machines SET
    last_cleaned_at = p_cleaned_at,
    next_cleaning_at = p_cleaned_at + make_interval(days => v_interval),
    updated_at = now()
  WHERE id = p_machine_id;
  PERFORM set_config('app.allow_machine_cleaning_update', 'false', true);
  RETURN v_log_id;
END;
$$;
REVOKE ALL ON FUNCTION public.create_cleaning_log(uuid, public.cleaning_type, timestamptz, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_cleaning_log(uuid, public.cleaning_type, timestamptz, text, jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.compute_next_cleaning_at(p_cleaned_at timestamptz, p_machine_id uuid)
RETURNS timestamptz LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public AS $$
  SELECT p_cleaned_at + make_interval(days => mm.default_cleaning_interval_days)
  FROM public.machines m
  INNER JOIN public.machine_models mm ON mm.id = m.model_id
  WHERE m.id = p_machine_id;
$$;
GRANT EXECUTE ON FUNCTION public.compute_next_cleaning_at(timestamptz, uuid) TO authenticated;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cleaning_checklists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cleaning_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cleaning_log_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_authenticated ON public.profiles FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY profiles_update_self ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() AND public.is_active_user()) WITH CHECK (id = auth.uid() AND public.is_active_user());
CREATE POLICY profiles_admin_manage ON public.profiles FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY locations_select_all_active_users ON public.locations FOR SELECT TO authenticated
  USING (public.is_active_user() AND is_active = true);
CREATE POLICY locations_admin_select_all ON public.locations FOR SELECT TO authenticated
  USING (public.is_admin());
CREATE POLICY locations_admin_write ON public.locations FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY machine_models_select ON public.machine_models FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY machine_models_admin_write ON public.machine_models FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY machines_select ON public.machines FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY machines_admin_insert ON public.machines FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY machines_admin_update ON public.machines FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY machines_admin_delete ON public.machines FOR DELETE TO authenticated USING (public.is_admin());

CREATE POLICY cleaning_checklists_select ON public.cleaning_checklists FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY cleaning_checklists_admin_write ON public.cleaning_checklists FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY cleaning_logs_select ON public.cleaning_logs FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY cleaning_log_items_select ON public.cleaning_log_items FOR SELECT TO authenticated USING (public.is_active_user());

CREATE POLICY maintenance_tasks_select ON public.maintenance_tasks FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY maintenance_tasks_admin_all ON public.maintenance_tasks FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY maintenance_tasks_technician_update_assigned ON public.maintenance_tasks FOR UPDATE TO authenticated
  USING (public.is_technician() AND assigned_to = auth.uid() AND public.is_active_user())
  WITH CHECK (public.is_technician() AND assigned_to = auth.uid() AND public.is_active_user());

CREATE POLICY maintenance_records_select ON public.maintenance_records FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY maintenance_records_insert_technician ON public.maintenance_records FOR INSERT TO authenticated
  WITH CHECK (public.is_active_user() AND performed_by = auth.uid() AND (public.is_technician() OR public.is_admin()));

CREATE POLICY issues_select ON public.issues FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY issues_insert_report ON public.issues FOR INSERT TO authenticated
  WITH CHECK (public.is_active_user() AND reported_by = auth.uid());
CREATE POLICY issues_admin_all ON public.issues FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY issues_technician_update_assigned ON public.issues FOR UPDATE TO authenticated
  USING (public.is_technician() AND assigned_to = auth.uid() AND public.is_active_user())
  WITH CHECK (public.is_technician() AND assigned_to = auth.uid() AND public.is_active_user());

CREATE POLICY attachments_select ON public.attachments FOR SELECT TO authenticated USING (public.is_active_user());
CREATE POLICY attachments_insert ON public.attachments FOR INSERT TO authenticated
  WITH CHECK (public.is_active_user() AND uploaded_by = auth.uid());
CREATE POLICY attachments_admin_delete ON public.attachments FOR DELETE TO authenticated USING (public.is_admin());

CREATE POLICY notifications_select_own ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.is_active_user());
CREATE POLICY notifications_update_own ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND public.is_active_user()) WITH CHECK (user_id = auth.uid() AND public.is_active_user());
CREATE POLICY notifications_insert_admin ON public.notifications FOR INSERT TO authenticated WITH CHECK (public.is_admin());

-- First admin (after Auth signup):
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'you@company.com';