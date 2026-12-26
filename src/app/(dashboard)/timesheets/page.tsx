"use client";

import * as React from "react";
import { Plus, Check, X } from "lucide-react";
import { useAuth } from "@/components/layout/AuthContext";
import { isManagerOrHR } from "@/lib/rbac";
import { formatCurrency, formatDate } from "@/lib/utils";
import { appendAuditLog } from "@/lib/audit";
import { INITIAL_PROJECTS } from "@/lib/demo-data";
import { Card } from "@/components/ui/Card";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

type TimesheetStatus = "draft" | "pending_approval" | "approved" | "rejected";

interface TimesheetRow {
  id: string;
  employee_name: string;
  employee_email: string;
  project_id: string;
  project_code: string;
  project_name: string;
  work_date: string;
  hours_worked: number;
  is_billable: boolean;
  description: string;
  hourly_rate: number;
  status: TimesheetStatus;
  rejection_reason?: string;
}

const INITIAL_TIMESHEETS: TimesheetRow[] = [
  {
    id: "ts-1",
    employee_name: "Raka Pratama",
    employee_email: "employee@deltahr.demo",
    project_id: "prj-1",
    project_code: "PRJ-2026-0001",
    project_name: "Core Banking Portal Upgrade",
    work_date: "2026-12-23",
    hours_worked: 8,
    is_billable: true,
    description: "Implemented auth middleware and token refresh flow",
    hourly_rate: 225000,
    status: "pending_approval",
  },
  {
    id: "ts-2",
    employee_name: "Dimas Wibowo",
    employee_email: "dimas.w@deltahr.demo",
    project_id: "prj-2",
    project_code: "PRJ-2026-0002",
    project_name: "HRIS Mobile Self-Service",
    work_date: "2026-12-24",
    hours_worked: 6.5,
    is_billable: true,
    description: "Responsive leave request drawer prototypes",
    hourly_rate: 195000,
    status: "pending_approval",
  },
  {
    id: "ts-3",
    employee_name: "Raka Pratama",
    employee_email: "employee@deltahr.demo",
    project_id: "prj-2",
    project_code: "PRJ-2026-0002",
    project_name: "HRIS Mobile Self-Service",
    work_date: "2026-12-22",
    hours_worked: 4,
    is_billable: false,
    description: "Internal sprint planning & code review",
    hourly_rate: 225000,
    status: "approved",
  },
];

const STATUS_BADGE: Record<
  TimesheetStatus,
  { label: string; variant: BadgeVariant }
> = {
  draft: { label: "Draft", variant: "neutral" },
  pending_approval: { label: "Pending Approval", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
};

export default function TimesheetsPage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const canApprove = isManagerOrHR(session?.role);

  const [rows, setRows] = React.useState<TimesheetRow[]>(INITIAL_TIMESHEETS);
  const [logModalOpen, setLogModalOpen] = React.useState(false);
  const [rejectTarget, setRejectTarget] = React.useState<TimesheetRow | null>(
    null
  );
  const [rejectionReason, setRejectionReason] = React.useState("");

  // Form state
  const [projectId, setProjectId] = React.useState(
    INITIAL_PROJECTS[0]?.project_id ?? "prj-1"
  );
  const [workDate, setWorkDate] = React.useState("2026-12-26");
  const [hoursWorked, setHoursWorked] = React.useState("8");
  const [isBillable, setIsBillable] = React.useState(true);
  const [description, setDescription] = React.useState("");
  const [submitStatus, setSubmitStatus] = React.useState<
    "draft" | "pending_approval"
  >("pending_approval");

  const visibleRows = React.useMemo(() => {
    if (canApprove) return rows;
    return rows.filter(
      (r) =>
        r.employee_email.toLowerCase() === (session?.email ?? "").toLowerCase()
    );
  }, [rows, canApprove, session?.email]);

  const approvedCostDelta = React.useMemo(
    () =>
      rows
        .filter((r) => r.status === "approved")
        .reduce((sum, r) => sum + r.hours_worked * r.hourly_rate, 0),
    [rows]
  );

  function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    const project = INITIAL_PROJECTS.find((p) => p.project_id === projectId);
    const hours = Number(hoursWorked);
    if (!project || !Number.isFinite(hours) || hours <= 0 || hours > 24) {
      toast({
        title: "Invalid hours",
        description: "Enter between 0.5 and 24 hours.",
        variant: "error",
      });
      return;
    }

    const newRow: TimesheetRow = {
      id: `ts-${Date.now()}`,
      employee_name: session?.fullName ?? "Employee",
      employee_email: session?.email ?? "employee@deltahr.demo",
      project_id: project.project_id,
      project_code: project.project_code,
      project_name: project.name,
      work_date: workDate,
      hours_worked: hours,
      is_billable: isBillable,
      description: description.trim() || "Project delivery work",
      hourly_rate: 225000,
      status: submitStatus,
    };

    setRows((prev) => [newRow, ...prev]);
    appendAuditLog({
      actor_name: session?.fullName ?? "Employee",
      actor_role: session?.role ?? "employee",
      action: `timesheet.${submitStatus}`,
      table_name: "timesheets",
      record_id: newRow.id,
      summary: `Logged ${hours}h on ${project.project_code} as ${submitStatus}`,
    });
    toast({
      title:
        submitStatus === "draft"
          ? "Saved as draft"
          : "Timesheet submitted",
      description: `${hours}h logged on ${project.project_code}.`,
      variant: "success",
    });
    setDescription("");
    setLogModalOpen(false);
  }

  function handleApprove(row: TimesheetRow) {
    if (!canApprove) return;
    setRows((prev) =>
      prev.map((r) =>
        r.id === row.id ? { ...r, status: "approved", rejection_reason: undefined } : r
      )
    );
    appendAuditLog({
      actor_name: session?.fullName ?? "Manager",
      actor_role: session?.role ?? "manager",
      action: "timesheet.approved",
      table_name: "timesheets",
      record_id: row.id,
      summary: `Approved ${row.hours_worked}h for ${row.employee_name} on ${row.project_code} (+${formatCurrency(
        row.hours_worked * row.hourly_rate
      )} actual labor cost)`,
    });
    toast({
      title: "Timesheet approved",
      description: `Project cost summary updated (+${formatCurrency(
        row.hours_worked * row.hourly_rate
      )}).`,
      variant: "success",
    });
  }

  function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectTarget || !rejectionReason.trim()) return;
    const reason = rejectionReason.trim();
    setRows((prev) =>
      prev.map((r) =>
        r.id === rejectTarget.id
          ? { ...r, status: "rejected", rejection_reason: reason }
          : r
      )
    );
    appendAuditLog({
      actor_name: session?.fullName ?? "Manager",
      actor_role: session?.role ?? "manager",
      action: "timesheet.rejected",
      table_name: "timesheets",
      record_id: rejectTarget.id,
      summary: `Rejected ${rejectTarget.employee_name}'s timesheet (${rejectTarget.project_code}): ${reason}`,
    });
    toast({
      title: "Timesheet rejected",
      description: `Reason recorded for ${rejectTarget.employee_name}.`,
      variant: "warning",
    });
    setRejectionReason("");
    setRejectTarget(null);
  }

  return (
    <section className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Timesheet Entries
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Log project hours and approve team submissions. Approved cost logged:{" "}
            <span className="font-data font-medium text-status-success">
              {formatCurrency(approvedCostDelta)}
            </span>
          </p>
        </div>
        <Button onClick={() => setLogModalOpen(true)}>
          <Plus className="h-4 w-4" />
          Log Hours
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[820px]">
            <thead className="bg-slate-50 border-b border-surface-border text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Employee</th>
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="px-4 py-3 font-medium">Work Date</th>
                <th className="px-4 py-3 font-medium text-right">Hours</th>
                <th className="px-4 py-3 font-medium">Billable</th>
                <th className="px-4 py-3 font-medium">Status</th>
                {canApprove && (
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {visibleRows.map((row) => {
                const st = STATUS_BADGE[row.status];
                return (
                  <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">
                        {row.employee_name}
                      </div>
                      <div className="text-xs text-slate-500 truncate max-w-[200px]">
                        {row.description}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-data text-xs text-brand-primary font-medium">
                        {row.project_code}
                      </div>
                      <div className="text-xs text-slate-600">
                        {row.project_name}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-data text-xs text-slate-700">
                      {formatDate(row.work_date)}
                    </td>
                    <td className="px-4 py-3 text-right font-data font-medium text-slate-900">
                      {row.hours_worked}h
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={row.is_billable ? "primary" : "neutral"}>
                        {row.is_billable ? "Billable" : "Internal"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={st.variant}>{st.label}</Badge>
                      {row.rejection_reason && (
                        <p className="text-[11px] text-status-danger mt-1 max-w-[180px] truncate">
                          {row.rejection_reason}
                        </p>
                      )}
                    </td>
                    {canApprove && (
                      <td className="px-4 py-3 text-right">
                        {row.status === "pending_approval" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleApprove(row)}
                              className="text-status-success border-emerald-200 hover:bg-status-success-soft"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setRejectTarget(row);
                                setRejectionReason("");
                              }}
                              className="text-status-danger border-red-200 hover:bg-status-danger-soft"
                            >
                              <X className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Log Hours Modal */}
      <Modal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        title="Log Timesheet Hours"
        description="Submit hours as draft or send directly for manager approval."
        footer={
          <>
            <Button variant="outline" onClick={() => setLogModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="timesheet-form">
              Save Entry
            </Button>
          </>
        }
      >
        <form id="timesheet-form" onSubmit={handleLogSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Project</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="w-full h-10 rounded-lg border border-surface-border bg-white px-3 text-sm"
            >
              {INITIAL_PROJECTS.map((p) => (
                <option key={p.project_id} value={p.project_id}>
                  {p.project_code} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Work Date
              </label>
              <input
                type="date"
                required
                value={workDate}
                onChange={(e) => setWorkDate(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm font-data"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Hours Worked
              </label>
              <input
                type="number"
                min={0.5}
                max={24}
                step={0.5}
                required
                value={hoursWorked}
                onChange={(e) => setHoursWorked(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm font-data"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summary of work completed..."
              className="w-full rounded-lg border border-surface-border p-3 text-sm"
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={isBillable}
                onChange={(e) => setIsBillable(e.target.checked)}
                className="rounded border-slate-300 text-brand-primary"
              />
              Billable to client
            </label>
            <select
              value={submitStatus}
              onChange={(e) =>
                setSubmitStatus(e.target.value as "draft" | "pending_approval")
              }
              className="h-9 rounded-lg border border-surface-border bg-white px-2.5 text-xs"
            >
              <option value="pending_approval">Submit for Approval</option>
              <option value="draft">Save as Draft</option>
            </select>
          </div>
        </form>
      </Modal>

      {/* Mandatory Rejection Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Timesheet"
        description={
          rejectTarget
            ? `Provide a mandatory rejection reason for ${rejectTarget.employee_name}.`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" form="ts-reject-form">
              Confirm Reject
            </Button>
          </>
        }
      >
        <form id="ts-reject-form" onSubmit={handleConfirmReject} className="space-y-3">
          <label className="text-xs font-medium text-slate-700">
            Rejection Reason *
          </label>
          <textarea
            required
            rows={3}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Explain why this timesheet entry is being rejected..."
            className="w-full rounded-lg border border-surface-border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-status-danger/30"
          />
        </form>
      </Modal>
    </section>
  );
}
