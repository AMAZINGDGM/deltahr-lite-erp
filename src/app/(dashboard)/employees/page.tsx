"use client";

import * as React from "react";
import { Search, Pencil, Lock } from "lucide-react";
import { useAuth } from "@/components/layout/AuthContext";
import { isHR, ROLE_LABELS } from "@/lib/rbac";
import { formatCurrency } from "@/lib/utils";
import {
  INITIAL_EMPLOYEES,
  type DirectoryEmployee,
} from "@/lib/demo-data";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import type { UserRole } from "@/types/database";

export default function EmployeesPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const canManageHR = isHR(session?.role);

  const [employees, setEmployees] =
    React.useState<DirectoryEmployee[]>(INITIAL_EMPLOYEES);
  const [search, setSearch] = React.useState("");
  const [departmentFilter, setDepartmentFilter] = React.useState("all");
  const [roleFilter, setRoleFilter] = React.useState<"all" | UserRole>("all");

  const [editing, setEditing] = React.useState<DirectoryEmployee | null>(null);
  const [rateDraft, setRateDraft] = React.useState("");

  const departments = React.useMemo(
    () => Array.from(new Set(employees.map((e) => e.department))).sort(),
    [employees]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchSearch =
        !q ||
        emp.full_name.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        emp.employee_code.toLowerCase().includes(q) ||
        emp.job_title.toLowerCase().includes(q);
      const matchDept =
        departmentFilter === "all" || emp.department === departmentFilter;
      const matchRole = roleFilter === "all" || emp.role === roleFilter;
      return matchSearch && matchDept && matchRole;
    });
  }, [employees, search, departmentFilter, roleFilter]);

  function openRateModal(emp: DirectoryEmployee) {
    setEditing(emp);
    setRateDraft(String(emp.hourly_rate));
  }

  function handleSaveRate(e: React.FormEvent) {
    e.preventDefault();
    if (!editing || !canManageHR) return;
    const numeric = Number(rateDraft);
    if (!Number.isFinite(numeric) || numeric < 0) {
      toast({
        title: "Invalid rate",
        description: "Hourly rate must be a non-negative number.",
        variant: "error",
      });
      return;
    }

    setEmployees((prev) =>
      prev.map((emp) =>
        emp.id === editing.id ? { ...emp, hourly_rate: numeric } : emp
      )
    );
    toast({
      title: "Hourly rate updated",
      description: `${editing.full_name} set to ${formatCurrency(numeric)}/hr.`,
      variant: "success",
    });
    setEditing(null);
  }

  return (
    <section className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Employee Directory
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Workforce roster, weekly capacity, leave balances, and status.
          </p>
        </div>
        {!canManageHR && (
          <Badge variant="neutral" className="self-start sm:self-auto">
            <Lock className="h-3 w-3" />
            Compensation hidden (HR only)
          </Badge>
        )}
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, or code..."
              className="w-full h-10 rounded-lg border border-surface-border bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary"
            />
          </div>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="h-10 rounded-lg border border-surface-border bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          >
            <option value="all">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
          <select
            value={roleFilter}
            onChange={(e) =>
              setRoleFilter(e.target.value as "all" | UserRole)
            }
            className="h-10 rounded-lg border border-surface-border bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          >
            <option value="all">All Roles</option>
            <option value="employee">Employee</option>
            <option value="manager">Manager</option>
            <option value="hr">HR Admin</option>
          </select>
        </div>
      </Card>

      {/* Directory Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[760px]">
            <thead className="bg-slate-50 border-b border-surface-border text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Department</th>
                <th className="px-4 py-3 font-medium">Job Title</th>
                <th className="px-4 py-3 font-medium text-right">
                  Capacity / Wk
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  Leave Balance
                </th>
                {canManageHR && (
                  <th className="px-4 py-3 font-medium text-right">
                    Hourly Rate
                  </th>
                )}
                <th className="px-4 py-3 font-medium">Status</th>
                {canManageHR && (
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filtered.map((emp) => (
                <tr
                  key={emp.id}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">
                      {emp.full_name}
                    </div>
                    <div className="text-xs text-slate-500">{emp.email}</div>
                    <div className="text-[11px] font-data text-slate-400">
                      {emp.employee_code} · {ROLE_LABELS[emp.role]}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {emp.department}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{emp.job_title}</td>
                  <td className="px-4 py-3 text-right font-data text-slate-700">
                    {emp.weekly_capacity_hours}h
                  </td>
                  <td className="px-4 py-3 text-right font-data text-slate-700">
                    {emp.annual_leave_balance}d
                  </td>
                  {canManageHR && (
                    <td className="px-4 py-3 text-right font-data text-slate-900">
                      {formatCurrency(emp.hourly_rate)}
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <Badge variant={emp.is_active ? "success" : "neutral"}>
                      {emp.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  {canManageHR && (
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openRateModal(emp)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Rate
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={canManageHR ? 8 : 6}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    No employees match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* HR-only Hourly Rate Edit Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Update Hourly Rate"
        description={
          editing
            ? `Adjust base hourly cost rate for ${editing.full_name} (${editing.employee_code}).`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button type="submit" form="edit-rate-form">
              Save Rate
            </Button>
          </>
        }
      >
        <form id="edit-rate-form" onSubmit={handleSaveRate} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="hourly-rate-input"
              className="text-xs font-medium text-slate-700"
            >
              Hourly Rate (IDR)
            </label>
            <input
              id="hourly-rate-input"
              type="number"
              min={0}
              step={1000}
              required
              value={rateDraft}
              onChange={(e) => setRateDraft(e.target.value)}
              className="w-full h-10 rounded-lg border border-surface-border px-3 font-data text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            />
          </div>
        </form>
      </Modal>
    </section>
  );
}
