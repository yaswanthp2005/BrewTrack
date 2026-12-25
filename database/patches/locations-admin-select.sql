-- Lets administrators list inactive locations (for deactivation management).
-- Safe to run multiple times if you wrap with policy existence checks in production.

CREATE POLICY locations_admin_select_all ON public.locations
  FOR SELECT
  TO authenticated
  USING (public.is_admin());