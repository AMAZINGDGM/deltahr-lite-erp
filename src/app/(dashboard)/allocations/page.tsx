"use client";

import * as React from "react";
import { Plus, Lock } from "lucide-react";
import { useAuth } from "@/components/layout/AuthContext";
import { isManagerOrHR } from "@/lib/rbac";
import {
  INITIAL_ALLOCATIONS,
  INITIAL_EMPLOYEES,
  INITIAL_PROJECTS,
  type AllocationEntry,
} from "@/lib/demo-data";
import { Card } from "@/components/ui/Card";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

function getLoadBadge(
  totalPct: number,
  totalHours: number
): { label: string; variant: BadgeVariant } {
  if (totalPct > 100 || totalHours > 40) {
    return { label: "Over-allocated", variant: "danger" };
  }
  if (totalPct >= 91) {
    return { label: "Tight", variant: "secondary" };
  }
  if (totalPct >= 70) {
    return { label: "Healthy", variant: "success" };
  }
  return { label: "Available", variant: "neutral" };
}

export default function AllocationsPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const canManage = isManagerOrHR(session?.role);

  const [allocations, setAllocations] =
    React.useState<AllocationEntry[]>(INITIAL_ALLOCATIONS);
  const [modalOpen, setModalOpen] = React.useState(false);

  const [empId, setEmpId] = React.useState(INITIAL_EMPLOYEES[2]?.id ?? "emp-3");
  const [prjId, setPrjId] = React.useState(INITIAL_PROJECTS[0]?.project_id ?? "prj-1");
  const [roleInProject, setRoleInProject] = React.useState("Software Engineer");
  const [plannedHours, setPlannedHours] = React.useState("16");

  const visibleAllocations = React.useMemo(() => {
    if (canManage) return allocations;
    return allocations.filter(
      (a) =>
        a.employee_email.toLowerCase() === (session?.email ?? "").toLowerCase()
    );
  }, [allocations, canManage, session?.email]);

  const employeeTotals = React.useMemo(() => {
    const map = new Map<
      string,
      {
        employee_name: string;
        employee_email: string;
        department: string;
        totalHours: number;
        totalPct: number;
        entries: AllocationEntry[];
      }
    >();

    for (const a of visibleAllocations) {
      const existing = map.get(a.employee_id) ?? {
        employee_name: a.employee_name,
        employee_email: a.employee_email,
        department: a.department,
        totalHours: 0,
        totalPct: 0,
        entries: [],
      };
      existing.totalHours += a.planned_hours_per_week;
      existing.totalPct += a.allocation_percent;
      existing.entries.push(a);
      map.set(a.employee_id, existing);
    }

    return Array.from(map.entries());
  }, [visibleAllocations]);

  function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage) return;

    const emp = INITIAL_EMPLOYEES.find((item) => item.id === empId);
    const prj = INITIAL_PROJECTS.find((item) => item.project_id === prjId);
    const hours = Number(plannedHours);

    if (!emp || !prj || !Number.isFinite(hours) || hours <= 0) {
      toast({
        title: "Invalid input",
        description: "Select a valid employee, project, and weekly hours.",
        variant: "error",
      });
      return;
    }

    const pct = Math.round((hours / 40) * 100);

    setAllocations((prev) => {
      const existingIdx = prev.findIndex(
        (a) => a.employee_id === emp.id && a.project_id === prj.project_id
      );
      if (existingIdx >= 0) {
        return prev.map((item, idx) =>
          idx === existingIdx
            ? {
                ...item,
                role_in_project: roleInProject.trim() || item.role_in_project,
                planned_hours_per_week: hours,
                allocation_percent: pct,
              }
            : item
        );
      }
      return [
        ...prev,
        {
          id: `al-${Date.now()}`,
          employee_id: emp.id,
          employee_name: emp.full_name,
          employee_email: emp.email,
          department: emp.department,
          project_id: prj.project_id,
          project_code: prj.project_code,
          project_name: prj.name,
          role_in_project: roleInProject.trim() || "Contributor",
          planned_hours_per_week: hours,
          allocation_percent: pct,
        },
      ];
    });

    toast({
      title: "Allocation saved",
      description: `${emp.full_name} assigned ${hours}h/wk (${pct}%) to ${prj.project_code}.`,
      variant: "success",
    });
    setModalOpen(false);
  }

  return (
    <section className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Resource Allocation
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Weekly capacity matrix across active projects (40h/week baseline).
          </p>
        </div>
        {canManage ? (
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Assign Resource
          </Button>
        ) : (
          <Badge variant="neutral" className="self-start sm:self-auto">
            <Lock className="h-3 w-3" />
            Read-only personal schedule
          </Badge>
        )}
      </div>

      {/* Allocation Matrix Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[780px]">
            <thead className="bg-slate-50 border-b border-surface-border text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Department</th>
                <th className="px-4 py-3 font-medium">Project Assignments</th>
                <th className="px-4 py-3 font-medium text-right">
                  Planned Hrs / Wk
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  Allocation %
                </th>
                <th className="px-4 py-3 font-medium">Capacity Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {employeeTotals.map(([id, group]) => {
                const load = getLoadBadge(group.totalPct, group.totalHours);
                return (
                  <tr
                    key={id}
                    className="hover:bg-slate-50/70 transition-colors align-top"
                  >
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">
                        {group.employee_name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {group.employee_email}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {group.department}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        {group.entries.map((entry) => (
                          <span
                            key={entry.id}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-surface-border bg-white px-2.5 py-1 text-xs"
                          >
                            <span className="font-data text-brand-primary font-medium">
                              {entry.project_code}
                            </span>
                            <span className="text-slate-600">
                              {entry.planned_hours_per_week}h ({entry.allocation_percent}%)
                            </span>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-data font-medium text-slate-900">
                      {group.totalHours}h
                    </td>
                    <td className="px-4 py-3.5 text-right font-data font-medium text-slate-900">
                      {group.totalPct}%
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={load.variant}>{load.label}</Badge>
                    </td>
                  </tr>
                );
              })}
              {employeeTotals.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    No resource allocations found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Assign / Update Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Assign or Update Allocation"
        description="Assign an employee to a project with weekly planned hours."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="allocation-form">
              Save Allocation
            </Button>
          </>
        }
      >
        <form id="allocation-form" onSubmit={handleAssign} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              Employee
            </label>
            <select
              value={empId}
              onChange={(e) => setEmpId(e.target.value)}
              className="w-full h-10 rounded-lg border border-surface-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            >
              {INITIAL_EMPLOYEES.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} — {emp.department}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              Project
            </label>
            <select
              value={prjId}
              onChange={(e) => setPrjId(e.target.value)}
              className="w-full h-10 rounded-lg border border-surface-border bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            >
              {INITIAL_PROJECTS.map((prj) => (
                <option key={prj.project_id} value={prj.project_id}>
                  {prj.project_code} — {prj.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Role in Project
              </label>
              <input
                type="text"
                value={roleInProject}
                onChange={(e) => setRoleInProject(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Planned Hours / Week
              </label>
              <input
                type="number"
                min={1}
                max={60}
                required
                value={plannedHours}
                onChange={(e) => setPlannedHours(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 font-data text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>
          </div>
        </form>
      </Modal>
    </section>
  );
}
