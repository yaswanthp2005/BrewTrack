-- BrewTrack dashboard & analytics RPCs (aggregation server-side).
-- Run after cleaning-management.sql and notifications-automation.sql (cleaning_tasks).

CREATE OR REPLACE FUNCTION public.get_dashboard_summary()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_role public.user_role;
  v_uid uuid := auth.uid();
  v_today date := current_date;
BEGIN
  IF v_uid IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  SELECT role INTO v_role FROM public.profiles WHERE id = v_uid AND is_active = true;

  IF v_role = 'admin'::public.user_role THEN
    RETURN jsonb_build_object(
      'role', 'admin',
      'total_machines', (SELECT count(*)::int FROM public.machines),
      'operational', (SELECT count(*)::int FROM public.machines WHERE status = 'operational'),
      'under_maintenance', (SELECT count(*)::int FROM public.machines WHERE status = 'under_maintenance'),
      'inactive', (SELECT count(*)::int FROM public.machines WHERE status = 'inactive'),
      'cleaning_due_today', (
        SELECT count(*)::int FROM public.machine_cleaning_schedules s
        INNER JOIN public.machines m ON m.id = s.machine_id
        WHERE m.status = 'operational' AND s.next_due_at IS NOT NULL
          AND s.next_due_at::date = v_today
      ),
      'cleaning_overdue', (
        SELECT count(*)::int FROM public.machine_cleaning_schedules s
        INNER JOIN public.machines m ON m.id = s.machine_id
        WHERE m.status = 'operational' AND s.next_due_at IS NOT NULL
          AND s.next_due_at < now()
      ),
      'open_issues', (
        SELECT count(*)::int FROM public.issues
        WHERE status NOT IN ('resolved'::public.issue_status, 'closed'::public.issue_status)
      ),
      'pending_maintenance', (
        SELECT count(*)::int FROM public.maintenance_tasks
        WHERE status IN ('pending'::public.maintenance_task_status, 'in_progress'::public.maintenance_task_status)
      )
    );
  END IF;

  IF v_role = 'cleaning_staff'::public.user_role THEN
    RETURN jsonb_build_object(
      'role', 'cleaning_staff',
      'assigned_tasks', (
        SELECT count(*)::int FROM public.cleaning_tasks t
        WHERE t.status = 'pending'::public.cleaning_task_status
          AND (t.assigned_staff_id = v_uid OR t.assigned_staff_id IS NULL)
      ),
      'due_today', (
        SELECT count(*)::int FROM public.cleaning_tasks t
        WHERE t.status = 'pending'::public.cleaning_task_status
          AND t.due_at::date = v_today
          AND (t.assigned_staff_id = v_uid OR t.assigned_staff_id IS NULL)
      ),
      'overdue', (
        SELECT count(*)::int FROM public.cleaning_tasks t
        WHERE t.status = 'pending'::public.cleaning_task_status
          AND t.due_at < now()
          AND (t.assigned_staff_id = v_uid OR t.assigned_staff_id IS NULL)
      )
    );
  END IF;

  IF v_role = 'technician'::public.user_role THEN
    RETURN jsonb_build_object(
      'role', 'technician',
      'assigned_maintenance', (
        SELECT count(*)::int FROM public.maintenance_tasks
        WHERE assigned_to = v_uid
          AND status IN ('pending'::public.maintenance_task_status, 'in_progress'::public.maintenance_task_status)
      ),
      'open_issues', (
        SELECT count(*)::int FROM public.issues
        WHERE assigned_to = v_uid
          AND status NOT IN ('resolved'::public.issue_status, 'closed'::public.issue_status)
      ),
      'high_priority', (
        SELECT count(*)::int FROM public.maintenance_tasks
        WHERE assigned_to = v_uid
          AND priority IN ('high'::public.task_priority, 'urgent'::public.task_priority)
          AND status IN ('pending'::public.maintenance_task_status, 'in_progress'::public.maintenance_task_status)
      ) + (
        SELECT count(*)::int FROM public.issues
        WHERE assigned_to = v_uid
          AND priority = 'urgent'::public.task_priority
          AND status NOT IN ('resolved'::public.issue_status, 'closed'::public.issue_status)
      )
    );
  END IF;

  -- employee (default)
  RETURN jsonb_build_object(
    'role', 'employee',
    'my_open_issues', (
      SELECT count(*)::int FROM public.issues
      WHERE reported_by = v_uid
        AND status NOT IN ('resolved'::public.issue_status, 'closed'::public.issue_status)
    ),
    'my_issues_total', (
      SELECT count(*)::int FROM public.issues WHERE reported_by = v_uid
    ),
    'total_machines', (SELECT count(*)::int FROM public.machines WHERE status <> 'inactive')
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.get_dashboard_summary() TO authenticated;

CREATE OR REPLACE FUNCTION public.get_dashboard_attention(p_limit integer DEFAULT 10)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH reasons AS (
    SELECT m.id AS machine_id, m.name, m.machine_code, l.name AS location_name,
           'overdue_cleaning'::text AS reason
    FROM public.machines m
    INNER JOIN public.locations l ON l.id = m.location_id
    INNER JOIN public.machine_cleaning_schedules s ON s.machine_id = m.id
    WHERE m.status = 'operational' AND s.next_due_at IS NOT NULL AND s.next_due_at < now()
    UNION ALL
    SELECT m.id, m.name, m.machine_code, l.name, 'under_maintenance'
    FROM public.machines m
    INNER JOIN public.locations l ON l.id = m.location_id
    WHERE m.status = 'under_maintenance'
    UNION ALL
    SELECT m.id, m.name, m.machine_code, l.name, 'maintenance_due'
    FROM public.machines m
    INNER JOIN public.locations l ON l.id = m.location_id
    INNER JOIN public.maintenance_tasks mt ON mt.machine_id = m.id
    WHERE mt.status IN ('pending', 'in_progress')
      AND mt.due_date IS NOT NULL
      AND mt.due_date <= (current_date + 7)
    UNION ALL
    SELECT m.id, m.name, m.machine_code, l.name, 'critical_issue'
    FROM public.machines m
    INNER JOIN public.locations l ON l.id = m.location_id
    INNER JOIN public.issues i ON i.machine_id = m.id
    WHERE i.priority = 'urgent'
      AND i.status NOT IN ('resolved', 'closed')
  ),
  grouped AS (
    SELECT machine_id, name, machine_code, location_name,
           array_agg(DISTINCT reason ORDER BY reason) AS reasons
    FROM reasons
    GROUP BY machine_id, name, machine_code, location_name
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'machine_id', machine_id,
    'name', name,
    'machine_code', machine_code,
    'location_name', location_name,
    'reasons', reasons
  ) ORDER BY name), '[]'::jsonb)
  FROM (SELECT * FROM grouped ORDER BY name LIMIT GREATEST(p_limit, 1)) sub;
$$;
GRANT EXECUTE ON FUNCTION public.get_dashboard_attention(integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_dashboard_upcoming_cleaning(
  p_limit integer DEFAULT 10,
  p_staff_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(up)), '[]'::jsonb)
  FROM (
    SELECT
      m.id AS machine_id,
      m.name,
      m.machine_code,
      l.name AS location_name,
      s.cleaning_type,
      s.next_due_at AS due_at,
      s.assigned_staff_id,
      p.full_name AS assignee_name,
      CASE
        WHEN s.next_due_at IS NOT NULL AND s.next_due_at < now() THEN 'overdue'
        WHEN s.next_due_at IS NOT NULL AND s.next_due_at::date = current_date THEN 'due_today'
        ELSE 'upcoming'
      END AS status_label
    FROM public.machine_cleaning_schedules s
    INNER JOIN public.machines m ON m.id = s.machine_id
    INNER JOIN public.locations l ON l.id = m.location_id
    LEFT JOIN public.profiles p ON p.id = s.assigned_staff_id
    WHERE m.status = 'operational'
      AND s.next_due_at IS NOT NULL
      AND (p_staff_id IS NULL OR s.assigned_staff_id = p_staff_id OR s.assigned_staff_id IS NULL)
    ORDER BY s.next_due_at ASC
    LIMIT GREATEST(p_limit, 1)
  ) up;
$$;
GRANT EXECUTE ON FUNCTION public.get_dashboard_upcoming_cleaning(integer, uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_dashboard_recent_activity(p_limit integer DEFAULT 12)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH activity AS (
    SELECT cl.id, 'cleaning'::text AS kind, cl.cleaned_at AS at, m.id AS machine_id, m.name AS machine_name,
           cl.cleaning_type::text AS detail
    FROM public.cleaning_logs cl
    INNER JOIN public.machines m ON m.id = cl.machine_id
    UNION ALL
    SELECT mr.id, 'maintenance', mr.serviced_at, m.id, m.name, mr.service_type
    FROM public.maintenance_records mr
    INNER JOIN public.machines m ON m.id = mr.machine_id
    UNION ALL
    SELECT i.id, 'issue', COALESCE(i.reported_at, i.created_at), m.id, m.name, i.title
    FROM public.issues i
    INNER JOIN public.machines m ON m.id = i.machine_id
    UNION ALL
    SELECT e.id, 'status_change', e.created_at, m.id, m.name,
           COALESCE(e.previous_status::text, '?') || ' → ' || e.new_status::text
    FROM public.machine_status_events e
    INNER JOIN public.machines m ON m.id = e.machine_id
  )
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', id,
    'kind', kind,
    'at', at,
    'machine_id', machine_id,
    'machine_name', machine_name,
    'detail', detail
  ) ORDER BY at DESC), '[]'::jsonb)
  FROM (SELECT * FROM activity ORDER BY at DESC LIMIT GREATEST(p_limit, 1)) sub;
$$;
GRANT EXECUTE ON FUNCTION public.get_dashboard_recent_activity(integer) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_dashboard_analytics(
  p_date_from date,
  p_date_to date,
  p_location_id uuid DEFAULT NULL,
  p_machine_id uuid DEFAULT NULL,
  p_cleaning_type public.cleaning_type DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_from timestamptz := p_date_from::timestamptz;
  v_to timestamptz := (p_date_to + 1)::timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not authorized to view analytics';
  END IF;

  RETURN jsonb_build_object(
    'cleaning_over_time', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('date', d, 'count', c) ORDER BY d), '[]'::jsonb)
      FROM (
        SELECT date_trunc('day', cl.cleaned_at)::date AS d, count(*)::int AS c
        FROM public.cleaning_logs cl
        INNER JOIN public.machines m ON m.id = cl.machine_id
        WHERE cl.cleaned_at >= v_from AND cl.cleaned_at < v_to
          AND (p_location_id IS NULL OR m.location_id = p_location_id)
          AND (p_machine_id IS NULL OR m.id = p_machine_id)
          AND (p_cleaning_type IS NULL OR cl.cleaning_type = p_cleaning_type)
        GROUP BY 1
      ) q
    ),
    'machine_availability', (
      SELECT jsonb_build_object(
        'operational', count(*) FILTER (WHERE status = 'operational'),
        'under_maintenance', count(*) FILTER (WHERE status = 'under_maintenance'),
        'inactive', count(*) FILTER (WHERE status = 'inactive')
      )
      FROM public.machines m
      WHERE (p_location_id IS NULL OR m.location_id = p_location_id)
        AND (p_machine_id IS NULL OR m.id = p_machine_id)
    ),
    'machines_by_location', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('location', location_name, 'count', c) ORDER BY c DESC), '[]'::jsonb)
      FROM (
        SELECT l.name AS location_name, count(*)::int AS c
        FROM public.machines m
        INNER JOIN public.locations l ON l.id = m.location_id
        WHERE (p_location_id IS NULL OR m.location_id = p_location_id)
          AND (p_machine_id IS NULL OR m.id = p_machine_id)
        GROUP BY l.id, l.name
      ) q
    ),
    'maintenance_over_time', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object('date', d, 'count', c) ORDER BY d), '[]'::jsonb)
      FROM (
        SELECT date_trunc('day', mr.serviced_at)::date AS d, count(*)::int AS c
        FROM public.maintenance_records mr
        INNER JOIN public.machines m ON m.id = mr.machine_id
        WHERE mr.serviced_at >= v_from AND mr.serviced_at < v_to
          AND (p_location_id IS NULL OR m.location_id = p_location_id)
          AND (p_machine_id IS NULL OR m.id = p_machine_id)
        GROUP BY 1
      ) q
    ),
    'downtime_over_time', (
      SELECT COALESCE(jsonb_agg(jsonb_build_object(
        'date', d,
        'minutes', minutes
      ) ORDER BY d), '[]'::jsonb)
      FROM (
        SELECT date_trunc('day', d.started_at)::date AS d,
          round(sum(
            EXTRACT(epoch FROM (COALESCE(d.ended_at, now()) - d.started_at)) / 60.0
          ))::int AS minutes
        FROM public.machine_downtime_events d
        INNER JOIN public.machines m ON m.id = d.machine_id
        WHERE d.started_at >= v_from AND d.started_at < v_to
          AND (p_location_id IS NULL OR m.location_id = p_location_id)
          AND (p_machine_id IS NULL OR m.id = p_machine_id)
        GROUP BY 1
      ) q
    )
  );
END;
$$;
GRANT EXECUTE ON FUNCTION public.get_dashboard_analytics(date, date, uuid, uuid, public.cleaning_type) TO authenticated;