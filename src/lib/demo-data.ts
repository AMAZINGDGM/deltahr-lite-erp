import type { ProjectStatus, UserRole } from "@/types/database";

export interface DirectoryEmployee {
  id: string;
  employee_code: string;
  full_name: string;
  email: string;
  department: string;
  job_title: string;
  role: UserRole;
  weekly_capacity_hours: number;
  annual_leave_balance: number;
  hourly_rate: number;
  is_active: boolean;
}

export interface ProjectSummaryItem {
  project_id: string;
  project_code: string;
  name: string;
  client_name: string;
  pm_name: string;
  status: ProjectStatus;
  allocated_budget: number;
  actual_labor_cost: number;
  remaining_budget: number;
  burn_rate_pct: number;
}

export interface AllocationEntry {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_email: string;
  department: string;
  project_id: string;
  project_code: string;
  project_name: string;
  role_in_project: string;
  planned_hours_per_week: number;
  allocation_percent: number;
}

export const INITIAL_EMPLOYEES: DirectoryEmployee[] = [
  {
    id: "emp-1",
    employee_code: "EMP-2026-0007",
    full_name: "Siti Rahmawati",
    email: "hr@deltahr.demo",
    department: "Human Resources",
    job_title: "Head of People Operations",
    role: "hr",
    weekly_capacity_hours: 40,
    annual_leave_balance: 14,
    hourly_rate: 285000,
    is_active: true,
  },
  {
    id: "emp-2",
    employee_code: "EMP-2026-0042",
    full_name: "Nadia Kusuma",
    email: "manager@deltahr.demo",
    department: "Engineering",
    job_title: "Engineering Manager",
    role: "manager",
    weekly_capacity_hours: 40,
    annual_leave_balance: 10,
    hourly_rate: 310000,
    is_active: true,
  },
  {
    id: "emp-3",
    employee_code: "EMP-2026-0104",
    full_name: "Raka Pratama",
    email: "employee@deltahr.demo",
    department: "Engineering",
    job_title: "Senior Software Engineer",
    role: "employee",
    weekly_capacity_hours: 40,
    annual_leave_balance: 9,
    hourly_rate: 225000,
    is_active: true,
  },
  {
    id: "emp-4",
    employee_code: "EMP-2026-0118",
    full_name: "Dimas Wibowo",
    email: "dimas.w@deltahr.demo",
    department: "Product & Design",
    job_title: "Product Designer",
    role: "employee",
    weekly_capacity_hours: 40,
    annual_leave_balance: 12,
    hourly_rate: 195000,
    is_active: true,
  },
  {
    id: "emp-5",
    employee_code: "EMP-2026-0129",
    full_name: "Ayu Lestari",
    email: "ayu.l@deltahr.demo",
    department: "Finance & Ops",
    job_title: "Project Controller",
    role: "employee",
    weekly_capacity_hours: 40,
    annual_leave_balance: 11,
    hourly_rate: 205000,
    is_active: true,
  },
  {
    id: "emp-6",
    employee_code: "EMP-2026-0135",
    full_name: "Budi Santoso",
    email: "budi.s@deltahr.demo",
    department: "Engineering",
    job_title: "DevOps Engineer",
    role: "employee",
    weekly_capacity_hours: 40,
    annual_leave_balance: 6,
    hourly_rate: 240000,
    is_active: false,
  },
];

export const INITIAL_PROJECTS: ProjectSummaryItem[] = [
  {
    project_id: "prj-1",
    project_code: "PRJ-2026-0001",
    name: "Core Banking Portal Upgrade",
    client_name: "Bank Nusantara",
    pm_name: "Nadia Kusuma",
    status: "active",
    allocated_budget: 850000000,
    actual_labor_cost: 530400000,
    remaining_budget: 319600000,
    burn_rate_pct: 62.4,
  },
  {
    project_id: "prj-2",
    project_code: "PRJ-2026-0002",
    name: "HRIS Mobile Self-Service",
    client_name: "Internal",
    pm_name: "Nadia Kusuma",
    status: "active",
    allocated_budget: 320000000,
    actual_labor_cost: 265600000,
    remaining_budget: 54400000,
    burn_rate_pct: 83.0,
  },
  {
    project_id: "prj-3",
    project_code: "PRJ-2026-0003",
    name: "Cloud ERP Data Migration",
    client_name: "PT Sinar Logistik",
    pm_name: "Siti Rahmawati",
    status: "active",
    allocated_budget: 540000000,
    actual_labor_cost: 507600000,
    remaining_budget: 32400000,
    burn_rate_pct: 94.0,
  },
];

export const INITIAL_ALLOCATIONS: AllocationEntry[] = [
  {
    id: "al-1",
    employee_id: "emp-3",
    employee_name: "Raka Pratama",
    employee_email: "employee@deltahr.demo",
    department: "Engineering",
    project_id: "prj-1",
    project_code: "PRJ-2026-0001",
    project_name: "Core Banking Portal Upgrade",
    role_in_project: "Lead Frontend",
    planned_hours_per_week: 24,
    allocation_percent: 60,
  },
  {
    id: "al-2",
    employee_id: "emp-3",
    employee_name: "Raka Pratama",
    employee_email: "employee@deltahr.demo",
    department: "Engineering",
    project_id: "prj-2",
    project_code: "PRJ-2026-0002",
    project_name: "HRIS Mobile Self-Service",
    role_in_project: "Frontend Architect",
    planned_hours_per_week: 12,
    allocation_percent: 30,
  },
  {
    id: "al-3",
    employee_id: "emp-4",
    employee_name: "Dimas Wibowo",
    employee_email: "dimas.w@deltahr.demo",
    department: "Product & Design",
    project_id: "prj-2",
    project_code: "PRJ-2026-0002",
    project_name: "HRIS Mobile Self-Service",
    role_in_project: "UI/UX Lead",
    planned_hours_per_week: 32,
    allocation_percent: 80,
  },
  {
    id: "al-4",
    employee_id: "emp-4",
    employee_name: "Dimas Wibowo",
    employee_email: "dimas.w@deltahr.demo",
    department: "Product & Design",
    project_id: "prj-1",
    project_code: "PRJ-2026-0001",
    project_name: "Core Banking Portal Upgrade",
    role_in_project: "Design Reviewer",
    planned_hours_per_week: 8,
    allocation_percent: 20,
  },
  {
    id: "al-5",
    employee_id: "emp-2",
    employee_name: "Nadia Kusuma",
    employee_email: "manager@deltahr.demo",
    department: "Engineering",
    project_id: "prj-1",
    project_code: "PRJ-2026-0001",
    project_name: "Core Banking Portal Upgrade",
    role_in_project: "Project Manager",
    planned_hours_per_week: 28,
    allocation_percent: 70,
  },
  {
    id: "al-6",
    employee_id: "emp-2",
    employee_name: "Nadia Kusuma",
    employee_email: "manager@deltahr.demo",
    department: "Engineering",
    project_id: "prj-3",
    project_code: "PRJ-2026-0003",
    project_name: "Cloud ERP Data Migration",
    role_in_project: "Tech Advisor",
    planned_hours_per_week: 16,
    allocation_percent: 40,
  },
  {
    id: "al-7",
    employee_id: "emp-5",
    employee_name: "Ayu Lestari",
    employee_email: "ayu.l@deltahr.demo",
    department: "Finance & Ops",
    project_id: "prj-3",
    project_code: "PRJ-2026-0003",
    project_name: "Cloud ERP Data Migration",
    role_in_project: "Cost Analyst",
    planned_hours_per_week: 32,
    allocation_percent: 80,
  },
];
