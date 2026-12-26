-- ============================================================================
-- DeltaHR — HRIS & Project Resource Allocation (Lite ERP)
-- Phase 1 Database Schema, Triggers, Views, RLS Policies & Seed Data
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. ENUMS
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE public.user_role AS ENUM ('employee', 'manager', 'hr');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.request_status AS ENUM ('draft', 'pending', 'approved', 'rejected', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.leave_type AS ENUM ('annual', 'sick', 'personal', 'maternity', 'paternity', 'unpaid');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.project_status AS ENUM ('planning', 'active', 'on_hold', 'completed', 'cancelled');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.departments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT,
  head_id     UUID,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id                   UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  employee_code        TEXT NOT NULL UNIQUE,
  full_name            TEXT NOT NULL,
  email                TEXT NOT NULL UNIQUE,
  role                 public.user_role NOT NULL DEFAULT 'employee',
  department_id        UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  job_title            TEXT,
  phone                TEXT,
  hourly_rate          NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (hourly_rate >= 0),
  annual_leave_balance NUMERIC(5, 2) NOT NULL DEFAULT 12 CHECK (annual_leave_balance >= 0),
  is_active            BOOLEAN NOT NULL DEFAULT true,
  joined_at            DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

DO $$ BEGIN
  ALTER TABLE public.departments
    ADD CONSTRAINT fk_departments_head
    FOREIGN KEY (head_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.projects (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_code  TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  client_name   TEXT,
  description   TEXT,
  status        public.project_status NOT NULL DEFAULT 'planning',
  manager_id    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  department_id UUID REFERENCES public.departments(id) ON DELETE SET NULL,
  budget_amount NUMERIC(16, 2) NOT NULL DEFAULT 0 CHECK (budget_amount >= 0),
  start_date    DATE NOT NULL,
  end_date      DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_project_dates CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS public.resource_allocations (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id       UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  employee_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role_in_project  TEXT NOT NULL,
  allocation_pct   NUMERIC(5, 2) NOT NULL CHECK (allocation_pct > 0 AND allocation_pct <= 100),
  hourly_bill_rate NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (hourly_bill_rate >= 0),
  start_date       DATE NOT NULL,
  end_date         DATE,
  notes            TEXT,
  created_by       UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_allocation_dates CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS public.timesheets (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id   UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  employee_id  UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  work_date    DATE NOT NULL,
  hours_worked NUMERIC(5, 2) NOT NULL CHECK (hours_worked > 0 AND hours_worked <= 24),
  is_billable  BOOLEAN NOT NULL DEFAULT true,
  description  TEXT,
  status       public.request_status NOT NULL DEFAULT 'draft',
  approved_by  UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.leave_requests (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_no      TEXT NOT NULL UNIQUE,
  employee_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  leave_type       public.leave_type NOT NULL,
  start_date       DATE NOT NULL,
  end_date         DATE NOT NULL,
  total_days       NUMERIC(5, 2) NOT NULL CHECK (total_days > 0),
  reason           TEXT,
  status           public.request_status NOT NULL DEFAULT 'pending',
  approver_id      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at      TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_leave_dates CHECK (end_date >= start_date)
);

CREATE TABLE IF NOT EXISTS public.overtime_requests (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_no      TEXT NOT NULL UNIQUE,
  employee_id      UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id       UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  work_date        DATE NOT NULL,
  hours            NUMERIC(5, 2) NOT NULL CHECK (hours > 0 AND hours <= 12),
  multiplier       NUMERIC(3, 2) NOT NULL DEFAULT 1.50 CHECK (multiplier >= 1.0),
  reason           TEXT,
  status           public.request_status NOT NULL DEFAULT 'pending',
  approver_id      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at      TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id   UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role public.user_role,
  action     TEXT NOT NULL,
  table_name TEXT NOT NULL,
  record_id  UUID,
  old_data   JSONB,
  new_data   JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for common ERP lookups
CREATE INDEX IF NOT EXISTS idx_profiles_department ON public.profiles(department_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_projects_status ON public.projects(status);
CREATE INDEX IF NOT EXISTS idx_projects_manager ON public.projects(manager_id);
CREATE INDEX IF NOT EXISTS idx_allocations_project ON public.resource_allocations(project_id);
CREATE INDEX IF NOT EXISTS idx_allocations_employee ON public.resource_allocations(employee_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_project_date ON public.timesheets(project_id, work_date);
CREATE INDEX IF NOT EXISTS idx_timesheets_employee_date ON public.timesheets(employee_id, work_date);
CREATE INDEX IF NOT EXISTS idx_leave_employee_status ON public.leave_requests(employee_id, status);
CREATE INDEX IF NOT EXISTS idx_overtime_employee_status ON public.overtime_requests(employee_id, status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_table_created ON public.audit_logs(table_name, created_at DESC);

-- ----------------------------------------------------------------------------
-- 3. HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS public.user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code TEXT;
BEGIN
  v_code := 'EMP-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 9000) + 1000)::int::text, 4, '0');
  INSERT INTO public.profiles (id, employee_code, full_name, email, role)
  VALUES (
    NEW.id,
    v_code,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    COALESCE((NEW.raw_user_meta_data->>'role')::public.user_role, 'employee')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'departments', 'profiles', 'projects', 'resource_allocations',
    'timesheets', 'leave_requests', 'overtime_requests'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;', t, t);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();',
      t, t
    );
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 4. VIEWS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW public.project_cost_summary AS
SELECT
  p.id AS project_id,
  p.project_code,
  p.name AS project_name,
  p.status,
  p.budget_amount,
  COUNT(DISTINCT ra.employee_id)::INT AS allocated_employees,
  COALESCE(SUM(ts.hours_worked), 0)::NUMERIC(12, 2) AS total_hours_logged,
  COALESCE(SUM(CASE WHEN ts.is_billable THEN ts.hours_worked ELSE 0 END), 0)::NUMERIC(12, 2) AS billable_hours,
  COALESCE(SUM(ts.hours_worked * pr.hourly_rate), 0)::NUMERIC(16, 2) AS actual_labor_cost,
  (p.budget_amount - COALESCE(SUM(ts.hours_worked * pr.hourly_rate), 0))::NUMERIC(16, 2) AS remaining_budget,
  CASE
    WHEN p.budget_amount > 0
      THEN ROUND((COALESCE(SUM(ts.hours_worked * pr.hourly_rate), 0) / p.budget_amount) * 100, 2)
    ELSE 0
  END::NUMERIC(7, 2) AS budget_utilization_pct
FROM public.projects p
LEFT JOIN public.resource_allocations ra ON ra.project_id = p.id
LEFT JOIN public.timesheets ts ON ts.project_id = p.id AND ts.status = 'approved'
LEFT JOIN public.profiles pr ON pr.id = ts.employee_id
GROUP BY p.id, p.project_code, p.name, p.status, p.budget_amount;

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.overtime_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- departments
CREATE POLICY departments_select ON public.departments FOR SELECT TO authenticated USING (true);
CREATE POLICY departments_insert ON public.departments FOR INSERT TO authenticated WITH CHECK (public.current_user_role() = 'hr');
CREATE POLICY departments_update ON public.departments FOR UPDATE TO authenticated USING (public.current_user_role() = 'hr') WITH CHECK (public.current_user_role() = 'hr');
CREATE POLICY departments_delete ON public.departments FOR DELETE TO authenticated USING (public.current_user_role() = 'hr');

-- profiles
CREATE POLICY profiles_select ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.current_user_role() IN ('manager', 'hr'));
CREATE POLICY profiles_insert ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() = 'hr');
CREATE POLICY profiles_update ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.current_user_role() = 'hr')
  WITH CHECK (id = auth.uid() OR public.current_user_role() = 'hr');
CREATE POLICY profiles_delete ON public.profiles FOR DELETE TO authenticated
  USING (public.current_user_role() = 'hr');

-- projects
CREATE POLICY projects_select ON public.projects FOR SELECT TO authenticated USING (true);
CREATE POLICY projects_insert ON public.projects FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('manager', 'hr'));
CREATE POLICY projects_update ON public.projects FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('manager', 'hr'))
  WITH CHECK (public.current_user_role() IN ('manager', 'hr'));
CREATE POLICY projects_delete ON public.projects FOR DELETE TO authenticated
  USING (public.current_user_role() = 'hr');

-- resource_allocations
CREATE POLICY allocations_select ON public.resource_allocations FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR public.current_user_role() IN ('manager', 'hr'));
CREATE POLICY allocations_insert ON public.resource_allocations FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() IN ('manager', 'hr'));
CREATE POLICY allocations_update ON public.resource_allocations FOR UPDATE TO authenticated
  USING (public.current_user_role() IN ('manager', 'hr'))
  WITH CHECK (public.current_user_role() IN ('manager', 'hr'));
CREATE POLICY allocations_delete ON public.resource_allocations FOR DELETE TO authenticated
  USING (public.current_user_role() IN ('manager', 'hr'));

-- timesheets
CREATE POLICY timesheets_select ON public.timesheets FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR public.current_user_role() IN ('manager', 'hr'));
CREATE POLICY timesheets_insert ON public.timesheets FOR INSERT TO authenticated
  WITH CHECK (employee_id = auth.uid());
CREATE POLICY timesheets_update ON public.timesheets FOR UPDATE TO authenticated
  USING (
    (employee_id = auth.uid() AND status IN ('draft', 'pending'))
    OR public.current_user_role() IN ('manager', 'hr')
  )
  WITH CHECK (
    (employee_id = auth.uid() AND status IN ('draft', 'pending'))
    OR public.current_user_role() IN ('manager', 'hr')
  );
CREATE POLICY timesheets_delete ON public.timesheets FOR DELETE TO authenticated
  USING (
    (employee_id = auth.uid() AND status = 'draft')
    OR public.current_user_role() = 'hr'
  );

-- leave_requests
CREATE POLICY leave_select ON public.leave_requests FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR public.current_user_role() IN ('manager', 'hr'));
CREATE POLICY leave_insert ON public.leave_requests FOR INSERT TO authenticated
  WITH CHECK (employee_id = auth.uid());
CREATE POLICY leave_update ON public.leave_requests FOR UPDATE TO authenticated
  USING (
    (employee_id = auth.uid() AND status = 'pending')
    OR public.current_user_role() IN ('manager', 'hr')
  )
  WITH CHECK (
    (employee_id = auth.uid() AND status IN ('pending', 'cancelled'))
    OR public.current_user_role() IN ('manager', 'hr')
  );
CREATE POLICY leave_delete ON public.leave_requests FOR DELETE TO authenticated
  USING (public.current_user_role() = 'hr');

-- overtime_requests
CREATE POLICY overtime_select ON public.overtime_requests FOR SELECT TO authenticated
  USING (employee_id = auth.uid() OR public.current_user_role() IN ('manager', 'hr'));
CREATE POLICY overtime_insert ON public.overtime_requests FOR INSERT TO authenticated
  WITH CHECK (employee_id = auth.uid());
CREATE POLICY overtime_update ON public.overtime_requests FOR UPDATE TO authenticated
  USING (
    (employee_id = auth.uid() AND status = 'pending')
    OR public.current_user_role() IN ('manager', 'hr')
  )
  WITH CHECK (
    (employee_id = auth.uid() AND status IN ('pending', 'cancelled'))
    OR public.current_user_role() IN ('manager', 'hr')
  );
CREATE POLICY overtime_delete ON public.overtime_requests FOR DELETE TO authenticated
  USING (public.current_user_role() = 'hr');

-- audit_logs (APPEND-ONLY: no UPDATE or DELETE policies)
CREATE POLICY audit_logs_select ON public.audit_logs FOR SELECT TO authenticated
  USING (public.current_user_role() = 'hr');
CREATE POLICY audit_logs_insert ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (actor_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 6. SEED DATA (Safe, idempotent)
-- ----------------------------------------------------------------------------
INSERT INTO public.departments (code, name, description) VALUES
  ('ENG', 'Engineering', 'Software engineering, architecture, and DevOps'),
  ('PRD', 'Product & Design', 'Product management, UX research, and UI design'),
  ('HRD', 'Human Resources', 'People operations, talent acquisition, and payroll'),
  ('FIN', 'Finance & Ops', 'Financial planning, procurement, and billing')
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.projects (
  project_code, name, client_name, description, status, department_id, budget_amount, start_date, end_date
)
SELECT
  seed.project_code,
  seed.name,
  seed.client_name,
  seed.description,
  seed.status::public.project_status,
  d.id,
  seed.budget_amount,
  seed.start_date::date,
  seed.end_date::date
FROM (VALUES
  ('PRJ-2026-0001', 'Core Banking Portal Upgrade', 'Bank Nusantara', 'Modernization of internal customer portal', 'active', 'ENG', 850000000, '2026-01-15', '2026-09-30'),
  ('PRJ-2026-0002', 'HRIS Mobile Self-Service', 'Internal', 'Employee PWA for leave, overtime, and timesheets', 'active', 'PRD', 320000000, '2026-03-01', '2026-08-31'),
  ('PRJ-2026-0003', 'Cloud ERP Data Migration', 'PT Sinar Logistik', 'Migration of legacy payroll & attendance records', 'planning', 'ENG', 540000000, '2026-05-01', '2026-12-15')
) AS seed(project_code, name, client_name, description, status, dept_code, budget_amount, start_date, end_date)
LEFT JOIN public.departments d ON d.code = seed.dept_code
ON CONFLICT (project_code) DO NOTHING;
