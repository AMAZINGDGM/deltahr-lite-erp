### DeltaHR — HRIS & Project Resource Allocation (Lite ERP)

Modern **HRIS & Project Resource Allocation (Lite ERP)** web application and installable Progressive Web App (PWA) built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, and **Supabase (PostgreSQL)**.

Designed as an Information Systems (ERP specialization) portfolio project for IT consulting and service-based companies—demonstrating strict role-based access control (RBAC), leave/overtime approvals, project timesheets, automated labor cost burn rate tracking, and immutable audit logs.

- **Live Demo:** https://deltahr-lite-erp.vercel.app
- **Repository:** https://github.com/AMAZINGDGM/deltahr-lite-erp

#### Core Modules & Workflow
- **Master Data (Employees & Projects):** Employee directory with department mapping, weekly capacity, annual leave balance, and HR-restricted `hourly_rate`.
- **Resource Allocation:** Assign employees to projects with planned hours/week and visual utilization heatmap badges (Healthy / Tight / Over-allocated).
- **Timesheet Entries:** Log billable/non-billable hours per project (`draft` → `pending_approval` → `approved` / `rejected` with mandatory rejection reason).
- **Leave & Overtime Requests:** Structured document codes (`LVR-YYYY-XXXX` / `OTR-YYYY-XXXX`) with multi-role approval flow.
- **Automated Costing & Executive Dashboard:** Real-time calculation of `actual_labor_cost` vs `allocated_budget` (`burn_rate_pct`), team utilization KPIs, and pending approval shortcuts.
- **Audit Logs:** Append-only compliance trail restricted to `manager` and `hr` roles.

#### Tech Stack
- **Framework:** Next.js (App Router, TypeScript)
- **Styling & Icons:** Tailwind CSS, Lucide React
- **Database & Auth:** Supabase (PostgreSQL, Auth, RLS via `@supabase/ssr`)
- **Deployment:** Vercel

#### Local Setup
1. **Clone & install dependencies**
   ```bash
   git clone [https://github.com/AMAZINGDGM/deltahr-lite-erp.git](https://github.com/AMAZINGDGM/deltahr-lite-erp.git)
   cd deltahr-lite-erp
   npm install
   ```

2. **Configure environment variables** (`.env.local`)
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```

3. **Database & Auth**
   - Run `supabase/schema.sql` in the Supabase SQL Editor.
   - Create test accounts (`employee@deltahr.demo`, `manager@deltahr.demo`, `hr@deltahr.demo`) in **Authentication → Users** and assign their roles in `public.profiles`.

4. **Run locally**
   ```bash
   npm run dev
   ```

#### Security Notes
- Uses strict PostgreSQL Row Level Security (RLS) backed by `public.current_user_role()`.
- Never exposes `service_role` keys to the client; only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (stored as **Config** in Vercel).
- Real Supabase Auth sessions (`isDemo: false`) are strictly separated from Quick Demo Access (`isDemo: true`).
