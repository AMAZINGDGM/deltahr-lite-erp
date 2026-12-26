"use client";

import * as React from "react";
import { Plus, Check, X, Calendar, Clock } from "lucide-react";
import { useAuth } from "@/components/layout/AuthContext";
import { isManagerOrHR } from "@/lib/rbac";
import {
  formatDate,
  generateLeaveDocNo,
  generateOvertimeDocNo,
} from "@/lib/utils";
import { appendAuditLog } from "@/lib/audit";
import { INITIAL_PROJECTS } from "@/lib/demo-data";
import { Card } from "@/components/ui/Card";
import { Badge, type BadgeVariant } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

type FlowStatus = "draft" | "pending_approval" | "approved" | "rejected";
type LeaveKind = "annual" | "sick" | "unpaid" | "emergency";

interface LeaveItem {
  id: string;
  document_no: string;
  employee_name: string;
  employee_email: string;
  leave_type: LeaveKind;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: FlowStatus;
  rejection_reason?: string;
}

interface OvertimeItem {
  id: string;
  document_no: string;
  employee_name: string;
  employee_email: string;
  project_code: string;
  project_name: string;
  work_date: string;
  hours: number;
  reason: string;
  status: FlowStatus;
  rejection_reason?: string;
}

const INITIAL_LEAVES: LeaveItem[] = [
  {
    id: "lv-1",
    document_no: "LVR-2026-0142",
    employee_name: "Raka Pratama",
    employee_email: "employee@deltahr.demo",
    leave_type: "annual",
    start_date: "2026-12-28",
    end_date: "2026-12-30",
    total_days: 3,
    reason: "Year-end family holiday",
    status: "pending_approval",
  },
  {
    id: "lv-2",
    document_no: "LVR-2026-0139",
    employee_name: "Dimas Wibowo",
    employee_email: "dimas.w@deltahr.demo",
    leave_type: "sick",
    start_date: "2026-12-18",
    end_date: "2026-12-19",
    total_days: 2,
    reason: "Medical recovery (doctor note attached)",
    status: "approved",
  },
];

const INITIAL_OVERTIME: OvertimeItem[] = [
  {
    id: "ot-1",
    document_no: "OTR-2026-0088",
    employee_name: "Raka Pratama",
    employee_email: "employee@deltahr.demo",
    project_code: "PRJ-2026-0001",
    project_name: "Core Banking Portal Upgrade",
    work_date: "2026-12-26",
    hours: 4.5,
    reason: "Production cutover verification window",
    status: "pending_approval",
  },
  {
    id: "ot-2",
    document_no: "OTR-2026-0084",
    employee_name: "Ayu Lestari",
    employee_email: "ayu.l@deltahr.demo",
    project_code: "PRJ-2026-0003",
    project_name: "Cloud ERP Data Migration",
    work_date: "2026-12-20",
    hours: 3,
    reason: "Month-end reconciliation before migration freeze",
    status: "approved",
  },
];

const STATUS_BADGE: Record<FlowStatus, { label: string; variant: BadgeVariant }> = {
  draft: { label: "Draft", variant: "neutral" },
  pending_approval: { label: "Pending Approval", variant: "warning" },
  approved: { label: "Approved", variant: "success" },
  rejected: { label: "Rejected", variant: "danger" },
};

function calcDays(start: string, end: string): number {
  if (!start || !end) return 0;
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  if (Number.isNaN(s) || Number.isNaN(e) || e < s) return 0;
  return Math.floor((e - s) / (1000 * 60 * 60 * 24)) + 1;
}

export default function LeaveOvertimePage() {
  const { session } = useAuth();
  const { toast } = useToast();
  const canApprove = isManagerOrHR(session?.role);

  const [tab, setTab] = React.useState<"leave" | "overtime">("leave");
  const [leaves, setLeaves] = React.useState<LeaveItem[]>(INITIAL_LEAVES);
  const [overtimes, setOvertimes] =
    React.useState<OvertimeItem[]>(INITIAL_OVERTIME);

  const [leaveModalOpen, setLeaveModalOpen] = React.useState(false);
  const [otModalOpen, setOtModalOpen] = React.useState(false);
  const [rejectTarget, setRejectTarget] = React.useState<{
    kind: "leave" | "overtime";
    id: string;
    docNo: string;
    employeeName: string;
  } | null>(null);
  const [rejectionReason, setRejectionReason] = React.useState("");

  // Leave form
  const [leaveType, setLeaveType] = React.useState<LeaveKind>("annual");
  const [startDate, setStartDate] = React.useState("2026-12-28");
  const [endDate, setEndDate] = React.useState("2026-12-30");
  const [leaveReason, setLeaveReason] = React.useState("");

  // Overtime form
  const [otProjectId, setOtProjectId] = React.useState(
    INITIAL_PROJECTS[0]?.project_id ?? "prj-1"
  );
  const [otDate, setOtDate] = React.useState("2026-12-26");
  const [otHours, setOtHours] = React.useState("3");
  const [otReason, setOtReason] = React.useState("");

  const autoDays = calcDays(startDate, endDate);

  function handleCreateLeave(e: React.FormEvent) {
    e.preventDefault();
    if (autoDays <= 0) {
      toast({
        title: "Invalid date range",
        description: "End date must be on or after start date.",
        variant: "error",
      });
      return;
    }

    const docNo = generateLeaveDocNo(leaves.length + 143);
    const item: LeaveItem = {
      id: `lv-${Date.now()}`,
      document_no: docNo,
      employee_name: session?.fullName ?? "Employee",
      employee_email: session?.email ?? "employee@deltahr.demo",
      leave_type: leaveType,
      start_date: startDate,
      end_date: endDate,
      total_days: autoDays,
      reason: leaveReason.trim() || "Requested leave",
      status: "pending_approval",
    };

    setLeaves((prev) => [item, ...prev]);
    appendAuditLog({
      actor_name: session?.fullName ?? "Employee",
      actor_role: session?.role ?? "employee",
      action: "leave.submitted",
      table_name: "leave_requests",
      record_id: item.id,
      summary: `Submitted ${docNo} (${leaveType}, ${autoDays} day(s))`,
    });
    toast({
      title: "Leave request submitted",
      description: `${docNo} (${autoDays} days) awaiting approval.`,
      variant: "success",
    });
    setLeaveReason("");
    setLeaveModalOpen(false);
  }

  function handleCreateOvertime(e: React.FormEvent) {
    e.preventDefault();
    const prj = INITIAL_PROJECTS.find((p) => p.project_id === otProjectId);
    const hrs = Number(otHours);
    if (!prj || !Number.isFinite(hrs) || hrs <= 0 || hrs > 12) {
      toast({
        title: "Invalid overtime hours",
        description: "Enter between 0.5 and 12 hours.",
        variant: "error",
      });
      return;
    }

    const docNo = generateOvertimeDocNo(overtimes.length + 89);
    const item: OvertimeItem = {
      id: `ot-${Date.now()}`,
      document_no: docNo,
      employee_name: session?.fullName ?? "Employee",
      employee_email: session?.email ?? "employee@deltahr.demo",
      project_code: prj.project_code,
      project_name: prj.name,
      work_date: otDate,
      hours: hrs,
      reason: otReason.trim() || "Project deadline support",
      status: "pending_approval",
    };

    setOvertimes((prev) => [item, ...prev]);
    appendAuditLog({
      actor_name: session?.fullName ?? "Employee",
      actor_role: session?.role ?? "employee",
      action: "overtime.submitted",
      table_name: "overtime_requests",
      record_id: item.id,
      summary: `Submitted ${docNo} (${hrs}h on ${prj.project_code})`,
    });
    toast({
      title: "Overtime request submitted",
      description: `${docNo} (${hrs}h) awaiting approval.`,
      variant: "success",
    });
    setOtReason("");
    setOtModalOpen(false);
  }

  function handleApprove(kind: "leave" | "overtime", id: string, docNo: string) {
    if (!canApprove) return;
    if (kind === "leave") {
      setLeaves((prev) =>
        prev.map((l) =>
          l.id === id ? { ...l, status: "approved", rejection_reason: undefined } : l
        )
      );
    } else {
      setOvertimes((prev) =>
        prev.map((o) =>
          o.id === id ? { ...o, status: "approved", rejection_reason: undefined } : o
        )
      );
    }
    appendAuditLog({
      actor_name: session?.fullName ?? "Manager",
      actor_role: session?.role ?? "manager",
      action: `${kind}.approved`,
      table_name: kind === "leave" ? "leave_requests" : "overtime_requests",
      record_id: id,
      summary: `Approved ${docNo}`,
    });
    toast({
      title: "Request approved",
      description: `${docNo} marked as approved.`,
      variant: "success",
    });
  }

  function handleConfirmReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectTarget || !rejectionReason.trim()) return;
    const reason = rejectionReason.trim();

    if (rejectTarget.kind === "leave") {
      setLeaves((prev) =>
        prev.map((l) =>
          l.id === rejectTarget.id
            ? { ...l, status: "rejected", rejection_reason: reason }
            : l
        )
      );
    } else {
      setOvertimes((prev) =>
        prev.map((o) =>
          o.id === rejectTarget.id
            ? { ...o, status: "rejected", rejection_reason: reason }
            : o
        )
      );
    }

    appendAuditLog({
      actor_name: session?.fullName ?? "Manager",
      actor_role: session?.role ?? "manager",
      action: `${rejectTarget.kind}.rejected`,
      table_name:
        rejectTarget.kind === "leave" ? "leave_requests" : "overtime_requests",
      record_id: rejectTarget.id,
      summary: `Rejected ${rejectTarget.docNo}: ${reason}`,
    });
    toast({
      title: "Request rejected",
      description: `${rejectTarget.docNo} rejected with reason logged.`,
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
            Leaves &amp; Overtime
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage LVR and OTR requests with auditable approval workflows.
          </p>
        </div>
        <Button
          onClick={() =>
            tab === "leave" ? setLeaveModalOpen(true) : setOtModalOpen(true)
          }
        >
          <Plus className="h-4 w-4" />
          {tab === "leave" ? "New Leave Request" : "New Overtime Request"}
        </Button>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-surface-border">
        <button
          type="button"
          onClick={() => setTab("leave")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
            tab === "leave"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Calendar className="h-4 w-4" />
          Leave Requests ({leaves.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("overtime")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
            tab === "overtime"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Clock className="h-4 w-4" />
          Overtime Requests ({overtimes.length})
        </button>
      </div>

      {tab === "leave" ? (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[780px]">
              <thead className="bg-slate-50 border-b border-surface-border text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Document</th>
                  <th className="px-4 py-3 font-medium">Employee</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Dates</th>
                  <th className="px-4 py-3 font-medium text-right">Days</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  {canApprove && (
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {leaves.map((item) => {
                  const st = STATUS_BADGE[item.status];
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 font-data text-xs font-medium text-brand-primary">
                        {item.document_no}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {item.employee_name}
                        </div>
                        <div className="text-xs text-slate-500 truncate max-w-[200px]">
                          {item.reason}
                        </div>
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-700">
                        {item.leave_type}
                      </td>
                      <td className="px-4 py-3 font-data text-xs text-slate-700">
                        {formatDate(item.start_date)} — {formatDate(item.end_date)}
                      </td>
                      <td className="px-4 py-3 text-right font-data font-medium text-slate-900">
                        {item.total_days}d
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={st.variant}>{st.label}</Badge>
                        {item.rejection_reason && (
                          <p className="text-[11px] text-status-danger mt-1 max-w-[180px] truncate">
                            {item.rejection_reason}
                          </p>
                        )}
                      </td>
                      {canApprove && (
                        <td className="px-4 py-3 text-right">
                          {item.status === "pending_approval" ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleApprove("leave", item.id, item.document_no)
                                }
                                className="text-status-success border-emerald-200 hover:bg-status-success-soft"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setRejectTarget({
                                    kind: "leave",
                                    id: item.id,
                                    docNo: item.document_no,
                                    employeeName: item.employee_name,
                                  });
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
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[780px]">
              <thead className="bg-slate-50 border-b border-surface-border text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Document</th>
                  <th className="px-4 py-3 font-medium">Employee</th>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Work Date</th>
                  <th className="px-4 py-3 font-medium text-right">Hours</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  {canApprove && (
                    <th className="px-4 py-3 font-medium text-right">Action</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {overtimes.map((item) => {
                  const st = STATUS_BADGE[item.status];
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3 font-data text-xs font-medium text-brand-primary">
                        {item.document_no}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">
                          {item.employee_name}
                        </div>
                        <div className="text-xs text-slate-500 truncate max-w-[200px]">
                          {item.reason}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-data text-xs text-slate-700">
                          {item.project_code}
                        </div>
                        <div className="text-xs text-slate-500">
                          {item.project_name}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-data text-xs text-slate-700">
                        {formatDate(item.work_date)}
                      </td>
                      <td className="px-4 py-3 text-right font-data font-medium text-slate-900">
                        {item.hours}h
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={st.variant}>{st.label}</Badge>
                        {item.rejection_reason && (
                          <p className="text-[11px] text-status-danger mt-1 max-w-[180px] truncate">
                            {item.rejection_reason}
                          </p>
                        )}
                      </td>
                      {canApprove && (
                        <td className="px-4 py-3 text-right">
                          {item.status === "pending_approval" ? (
                            <div className="inline-flex items-center gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleApprove(
                                    "overtime",
                                    item.id,
                                    item.document_no
                                  )
                                }
                                className="text-status-success border-emerald-200 hover:bg-status-success-soft"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setRejectTarget({
                                    kind: "overtime",
                                    id: item.id,
                                    docNo: item.document_no,
                                    employeeName: item.employee_name,
                                  });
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
      )}

      {/* New Leave Modal */}
      <Modal
        open={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        title="New Leave Request (LVR)"
        footer={
          <>
            <Button variant="outline" onClick={() => setLeaveModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="leave-form">
              Submit Leave
            </Button>
          </>
        }
      >
        <form id="leave-form" onSubmit={handleCreateLeave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              Leave Type
            </label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value as LeaveKind)}
              className="w-full h-10 rounded-lg border border-surface-border bg-white px-3 text-sm"
            >
              <option value="annual">Annual Leave</option>
              <option value="sick">Sick Leave</option>
              <option value="unpaid">Unpaid Leave</option>
              <option value="emergency">Emergency Leave</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Start Date
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm font-data"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                End Date
              </label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm font-data"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Auto-calculated duration:{" "}
            <span className="font-data font-medium text-slate-900">
              {autoDays} day(s)
            </span>
          </p>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Reason</label>
            <textarea
              required
              rows={2}
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              className="w-full rounded-lg border border-surface-border p-3 text-sm"
            />
          </div>
        </form>
      </Modal>

      {/* New Overtime Modal */}
      <Modal
        open={otModalOpen}
        onClose={() => setOtModalOpen(false)}
        title="New Overtime Request (OTR)"
        footer={
          <>
            <Button variant="outline" onClick={() => setOtModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="ot-form">
              Submit Overtime
            </Button>
          </>
        }
      >
        <form id="ot-form" onSubmit={handleCreateOvertime} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              Linked Project
            </label>
            <select
              value={otProjectId}
              onChange={(e) => setOtProjectId(e.target.value)}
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
                value={otDate}
                onChange={(e) => setOtDate(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm font-data"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Hours Requested
              </label>
              <input
                type="number"
                min={0.5}
                max={12}
                step={0.5}
                required
                value={otHours}
                onChange={(e) => setOtHours(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm font-data"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Reason</label>
            <textarea
              required
              rows={2}
              value={otReason}
              onChange={(e) => setOtReason(e.target.value)}
              className="w-full rounded-lg border border-surface-border p-3 text-sm"
            />
          </div>
        </form>
      </Modal>

      {/* Mandatory Rejection Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Request"
        description={
          rejectTarget
            ? `Mandatory reason required to reject ${rejectTarget.docNo} (${rejectTarget.employeeName}).`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" form="lo-reject-form">
              Confirm Reject
            </Button>
          </>
        }
      >
        <form id="lo-reject-form" onSubmit={handleConfirmReject} className="space-y-3">
          <label className="text-xs font-medium text-slate-700">
            Rejection Reason *
          </label>
          <textarea
            required
            rows={3}
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Explain why this request is rejected..."
            className="w-full rounded-lg border border-surface-border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-status-danger/30"
          />
        </form>
      </Modal>
    </section>
  );
}
