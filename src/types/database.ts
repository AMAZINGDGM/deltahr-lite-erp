export type UserRole = "employee" | "manager" | "hr";

export type RequestStatus = "draft" | "pending" | "approved" | "rejected" | "cancelled";

export type LeaveType =
  | "annual"
  | "sick"
  | "personal"
  | "maternity"
  | "paternity"
  | "unpaid";

export type ProjectStatus =
  | "planning"
  | "active"
  | "on_hold"
  | "completed"
  | "cancelled";

export interface Department {
  id: string;
  code: string;
  name: string;
  description: string | null;
  head_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  employee_code: string;
  full_name: string;
  email: string;
  role: UserRole;
  department_id: string | null;
  job_title: string | null;
  phone: string | null;
  hourly_rate: number;
  annual_leave_balance: number;
  is_active: boolean;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  project_code: string;
  name: string;
  client_name: string | null;
  description: string | null;
  status: ProjectStatus;
  manager_id: string | null;
  department_id: string | null;
  budget_amount: number;
  start_date: string;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResourceAllocation {
  id: string;
  project_id: string;
  employee_id: string;
  role_in_project: string;
  allocation_pct: number;
  hourly_bill_rate: number;
  start_date: string;
  end_date: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Timesheet {
  id: string;
  project_id: string;
  employee_id: string;
  work_date: string;
  hours_worked: number;
  is_billable: boolean;
  description: string | null;
  status: RequestStatus;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeaveRequest {
  id: string;
  document_no: string;
  employee_id: string;
  leave_type: LeaveType;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string | null;
  status: RequestStatus;
  approver_id: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface OvertimeRequest {
  id: string;
  document_no: string;
  employee_id: string;
  project_id: string | null;
  work_date: string;
  hours: number;
  multiplier: number;
  reason: string | null;
  status: RequestStatus;
  approver_id: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_role: UserRole | null;
  action: string;
  table_name: string;
  record_id: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface ProjectCostSummary {
  project_id: string;
  project_code: string;
  project_name: string;
  status: ProjectStatus;
  budget_amount: number;
  allocated_employees: number;
  total_hours_logged: number;
  billable_hours: number;
  actual_labor_cost: number;
  remaining_budget: number;
  budget_utilization_pct: number;
}

export type Database = {
  public: {
    Tables: {
      departments: {
        Row: Department;
        Insert: Omit<Department, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<Department, "id" | "created_at" | "updated_at">>;
      };
      profiles: {
        Row: Profile;
        Insert: Omit<Profile, "created_at" | "updated_at">;
        Update: Partial<Omit<Profile, "id" | "created_at" | "updated_at">>;
      };
      projects: {
        Row: Project;
        Insert: Omit<Project, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<Project, "id" | "created_at" | "updated_at">>;
      };
      resource_allocations: {
        Row: ResourceAllocation;
        Insert: Omit<ResourceAllocation, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<
          Omit<ResourceAllocation, "id" | "created_at" | "updated_at">
        >;
      };
      timesheets: {
        Row: Timesheet;
        Insert: Omit<Timesheet, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<Timesheet, "id" | "created_at" | "updated_at">>;
      };
      leave_requests: {
        Row: LeaveRequest;
        Insert: Omit<LeaveRequest, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<Omit<LeaveRequest, "id" | "created_at" | "updated_at">>;
      };
      overtime_requests: {
        Row: OvertimeRequest;
        Insert: Omit<OvertimeRequest, "id" | "created_at" | "updated_at"> & {
          id?: string;
        };
        Update: Partial<
          Omit<OvertimeRequest, "id" | "created_at" | "updated_at">
        >;
      };
      audit_logs: {
        Row: AuditLog;
        Insert: Omit<AuditLog, "id" | "created_at"> & { id?: string };
        Update: never;
      };
    };
    Views: {
      project_cost_summary: {
        Row: ProjectCostSummary;
      };
    };
    Functions: {
      current_user_role: {
        Args: Record<PropertyKey, never>;
        Returns: UserRole;
      };
    };
    Enums: {
      user_role: UserRole;
      request_status: RequestStatus;
      leave_type: LeaveType;
      project_status: ProjectStatus;
    };
  };
};
