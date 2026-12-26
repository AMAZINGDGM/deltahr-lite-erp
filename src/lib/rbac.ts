import type { UserRole } from "@/types/database";

export const ROLES: readonly UserRole[] = ["employee", "manager", "hr"] as const;

export const ROLE_LABELS: Record<UserRole, string> = {
  employee: "Employee",
  manager: "Manager",
  hr: "HR Admin",
};

export type AppPermission =
  | "dashboard:view"
  | "employees:view"
  | "employees:manage"
  | "projects:view"
  | "projects:manage"
  | "allocations:view"
  | "allocations:manage"
  | "timesheets:view_own"
  | "timesheets:view_team"
  | "timesheets:approve"
  | "leave:request"
  | "leave:approve"
  | "overtime:request"
  | "overtime:approve"
  | "audit_logs:view";

const ROLE_PERMISSIONS: Record<UserRole, readonly AppPermission[]> = {
  employee: [
    "dashboard:view",
    "projects:view",
    "allocations:view",
    "timesheets:view_own",
    "leave:request",
    "overtime:request",
  ],
  manager: [
    "dashboard:view",
    "employees:view",
    "projects:view",
    "projects:manage",
    "allocations:view",
    "allocations:manage",
    "timesheets:view_own",
    "timesheets:view_team",
    "timesheets:approve",
    "leave:request",
    "leave:approve",
    "overtime:request",
    "overtime:approve",
  ],
  hr: [
    "dashboard:view",
    "employees:view",
    "employees:manage",
    "projects:view",
    "projects:manage",
    "allocations:view",
    "allocations:manage",
    "timesheets:view_own",
    "timesheets:view_team",
    "timesheets:approve",
    "leave:request",
    "leave:approve",
    "overtime:request",
    "overtime:approve",
    "audit_logs:view",
  ],
};

export function hasPermission(
  role: UserRole | null | undefined,
  permission: AppPermission
): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function isManagerOrHR(role: UserRole | null | undefined): boolean {
  return role === "manager" || role === "hr";
}

export function isHR(role: UserRole | null | undefined): boolean {
  return role === "hr";
}

export interface NavItemAccess {
  href: string;
  label: string;
  requiredPermission: AppPermission;
}

export const NAV_ACCESS: NavItemAccess[] = [
  { href: "/dashboard", label: "Dashboard", requiredPermission: "dashboard:view" },
  { href: "/employees", label: "Employees", requiredPermission: "employees:view" },
  { href: "/projects", label: "Projects", requiredPermission: "projects:view" },
  { href: "/allocations", label: "Allocations", requiredPermission: "allocations:view" },
  { href: "/timesheets", label: "Timesheets", requiredPermission: "timesheets:view_own" },
  { href: "/leave-overtime", label: "Leave & Overtime", requiredPermission: "leave:request" },
  { href: "/audit-logs", label: "Audit Logs", requiredPermission: "audit_logs:view" },
];
