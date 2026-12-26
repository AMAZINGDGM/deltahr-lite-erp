"use client";

import * as React from "react";
import { Plus, Pencil, Lock } from "lucide-react";
import { useAuth } from "@/components/layout/AuthContext";
import { isHR, isManagerOrHR } from "@/lib/rbac";
import { formatCurrency, generateProjectCode } from "@/lib/utils";
import { INITIAL_PROJECTS, type ProjectSummaryItem } from "@/lib/demo-data";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";

function getBurnBarColor(pct: number): string {
  if (pct > 90) return "bg-status-danger";
  if (pct >= 75) return "bg-brand-secondary";
  return "bg-status-success";
}

function getBurnTextColor(pct: number): string {
  if (pct > 90) return "text-status-danger";
  if (pct >= 75) return "text-brand-secondary";
  return "text-status-success";
}

export default function ProjectsPage() {
  const { session } = useAuth();
  const { toast } = useToast();

  const canEditProjects = isManagerOrHR(session?.role);
  const canEditBudget = isHR(session?.role);

  const [projects, setProjects] =
    React.useState<ProjectSummaryItem[]>(INITIAL_PROJECTS);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<ProjectSummaryItem | null>(null);

  const [name, setName] = React.useState("");
  const [clientName, setClientName] = React.useState("");
  const [pmName, setPmName] = React.useState("");
  const [budget, setBudget] = React.useState("");

  function openCreate() {
    setEditing(null);
    setName("");
    setClientName("");
    setPmName(session?.fullName ?? "Nadia Kusuma");
    setBudget("250000000");
    setModalOpen(true);
  }

  function openEdit(project: ProjectSummaryItem) {
    setEditing(project);
    setName(project.name);
    setClientName(project.client_name);
    setPmName(project.pm_name);
    setBudget(String(project.allocated_budget));
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!canEditProjects) return;

    const nextBudget = canEditBudget
      ? Math.max(0, Number(budget) || 0)
      : editing?.allocated_budget ?? 0;

    if (editing) {
      setProjects((prev) =>
        prev.map((p) => {
          if (p.project_id !== editing.project_id) return p;
          const remaining = nextBudget - p.actual_labor_cost;
          const burn =
            nextBudget > 0
              ? Number(((p.actual_labor_cost / nextBudget) * 100).toFixed(1))
              : 0;
          return {
            ...p,
            name: name.trim(),
            client_name: clientName.trim(),
            pm_name: pmName.trim(),
            allocated_budget: nextBudget,
            remaining_budget: remaining,
            burn_rate_pct: burn,
          };
        })
      );
      toast({
        title: "Project updated",
        description: `${editing.project_code} has been saved.`,
        variant: "success",
      });
    } else {
      const code = generateProjectCode(projects.length + 1);
      setProjects((prev) => [
        {
          project_id: `prj-${Date.now()}`,
          project_code: code,
          name: name.trim(),
          client_name: clientName.trim() || "Internal",
          pm_name: pmName.trim() || "Unassigned",
          status: "planning",
          allocated_budget: nextBudget,
          actual_labor_cost: 0,
          remaining_budget: nextBudget,
          burn_rate_pct: 0,
        },
        ...prev,
      ]);
      toast({
        title: "Project created",
        description: `${code} added to portfolio.`,
        variant: "success",
      });
    }

    setModalOpen(false);
  }

  return (
    <section className="space-y-6 animate-enter">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">
            Project Budgeting
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live labor cost burn rate pulled from{" "}
            <span className="font-data text-slate-700">
              project_cost_summary
            </span>
            .
          </p>
        </div>
        {canEditProjects && (
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {projects.map((p) => {
          const clampedPct = Math.min(100, Math.max(0, p.burn_rate_pct));
          return (
            <Card key={p.project_id}>
              <CardContent className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-data text-slate-400">
                      {p.project_code}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                      {p.name}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">
                      {p.client_name} · PM: {p.pm_name}
                    </p>
                  </div>
                  <Badge
                    variant={
                      p.burn_rate_pct > 90
                        ? "danger"
                        : p.burn_rate_pct >= 75
                        ? "secondary"
                        : "success"
                    }
                  >
                    {p.burn_rate_pct.toFixed(1)}%
                  </Badge>
                </div>

                <div className="space-y-1.5">
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getBurnBarColor(
                        p.burn_rate_pct
                      )}`}
                      style={{ width: `${clampedPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-data text-slate-500">
                    <span>Burn: {formatCurrency(p.actual_labor_cost)}</span>
                    <span>Cap: {formatCurrency(p.allocated_budget)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Budget Breakdown Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[820px]">
            <thead className="bg-slate-50 border-b border-surface-border text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Project</th>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">PM</th>
                <th className="px-4 py-3 font-medium text-right">
                  Allocated Budget
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  Actual Cost
                </th>
                <th className="px-4 py-3 font-medium text-right">Remaining</th>
                <th className="px-4 py-3 font-medium">Burn Rate</th>
                {canEditProjects && (
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {projects.map((p) => (
                <tr
                  key={p.project_id}
                  className="hover:bg-slate-50/70 transition-colors"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{p.name}</div>
                    <div className="text-[11px] font-data text-slate-400">
                      {p.project_code}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{p.client_name}</td>
                  <td className="px-4 py-3 text-slate-700">{p.pm_name}</td>
                  <td className="px-4 py-3 text-right font-data text-slate-900">
                    {formatCurrency(p.allocated_budget)}
                  </td>
                  <td className="px-4 py-3 text-right font-data text-slate-700">
                    {formatCurrency(p.actual_labor_cost)}
                  </td>
                  <td className="px-4 py-3 text-right font-data text-slate-900">
                    {formatCurrency(p.remaining_budget)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="w-32 space-y-1">
                      <span
                        className={`text-xs font-data font-medium ${getBurnTextColor(
                          p.burn_rate_pct
                        )}`}
                      >
                        {p.burn_rate_pct.toFixed(1)}%
                      </span>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${getBurnBarColor(
                            p.burn_rate_pct
                          )}`}
                          style={{
                            width: `${Math.min(100, Math.max(0, p.burn_rate_pct))}%`,
                          }}
                        />
                      </div>
                    </div>
                  </td>
                  {canEditProjects && (
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openEdit(p)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Project" : "Create New Project"}
        description={
          canEditBudget
            ? "HR Admin can modify project metadata and allocated budget."
            : "Managers can update metadata. Only HR Admin can modify allocated budget."
        }
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="project-form">
              {editing ? "Save Changes" : "Create Project"}
            </Button>
          </>
        }
      >
        <form id="project-form" onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">
              Project Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Client Name
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">
                Project Manager
              </label>
              <input
                type="text"
                value={pmName}
                onChange={(e) => setPmName(e.target.value)}
                className="w-full h-10 rounded-lg border border-surface-border px-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700 flex items-center gap-1.5">
              Allocated Budget (IDR)
              {!canEditBudget && (
                <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                  <Lock className="h-3 w-3" /> HR only
                </span>
              )}
            </label>
            <input
              type="number"
              min={0}
              step={1000000}
              disabled={!canEditBudget}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              className="w-full h-10 rounded-lg border border-surface-border px-3 font-data text-sm disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
            />
          </div>
        </form>
      </Modal>
    </section>
  );
}
