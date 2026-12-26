"use client";

import * as React from "react";
import Link from "next/link";
import {
  Wallet,
  Activity,
  Clock,
  AlertTriangle,
  ArrowRight,
  CalendarClock,
} from "lucide-react";
import { useAuth } from "@/components/layout/AuthContext";
import { formatCurrency } from "@/lib/utils";
import {
  INITIAL_ALLOCATIONS,
  INITIAL_PROJECTS,
} from "@/lib/demo-data";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

function burnColor(pct: number): string {
  if (pct > 90) return "bg-status-danger";
  if (pct >= 75) return "bg-brand-secondary";
  return "bg-status-success";
}

function heatCellClass(pct: number): string {
  if (pct > 100) return "bg-red-100 text-status-danger border-red-200";
  if (pct >= 91) return "bg-amber-100 text-brand-secondary border-amber-200";
  if (pct >= 70) return "bg-emerald-100 text-status-success border-emerald-200";
  return "bg-slate-100 text-slate-600 border-slate-200";
}

export default function DashboardPage() {
  const { session } = useAuth();

  const totalBudget = INITIAL_PROJECTS.reduce(
    (sum, p) => sum + p.allocated_budget,
    0
  );
  const totalActualCost = INITIAL_PROJECTS.reduce(
    (sum, p) => sum + p.actual_labor_cost,
    0
  );
  const criticalProjects = INITIAL_PROJECTS.filter(
    (p) => p.burn_rate_pct > 85
  ).length;

  const groupedUtilization = React.useMemo(() => {
    const map = new Map<string, { name: string; dept: string; pct: number; hours: number }>();
    for (const a of INITIAL_ALLOCATIONS) {
      const prev = map.get(a.employee_id) ?? {
        name: a.employee_name,
        dept: a.department,
        pct: 0,
        hours: 0,
      };
      prev.pct += a.allocation_percent;
      prev.hours += a.planned_hours_per_week;
      map.set(a.employee_id, prev);
    }
    return Array.from(map.values());
  }, []);

  const overallUtilization = groupedUtilization.length
    ? Math.round(
        groupedUtilization.reduce((s, g) => s + g.pct, 0) /
          groupedUtilization.length
      )
    : 0;

  const pendingApprovals = [
    {
      id: "ts-1",
      type: "Timesheet",
      code: "TS-2026-0412",
      who: "Raka Pratama · 8.0h",
      href: "/timesheets",
    },
    {
      id: "lv-1",
      type: "Leave",
      code: "LVR-2026-0142",
      who: "Raka Pratama · 3 days",
      href: "/leave-overtime",
    },
    {
      id: "ot-1",
      type: "Overtime",
      code: "OTR-2026-0088",
      who: "Raka Pratama · 4.5h",
      href: "/leave-overtime",
    },
  ];

  return (
    <section className="space-y-6 animate-enter">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Executive Dashboard
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Welcome back, {session?.fullName ?? "Team Member"}. Real-time snapshot
          of labor cost, utilization, and approvals.
        </p>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500">
                Total Actual Labor Cost
              </p>
              <p className="text-xl font-semibold font-data text-slate-900 mt-1.5 truncate">
                {formatCurrency(totalActualCost)}
              </p>
              <p className="text-[11px] font-data text-slate-400 mt-1">
                of {formatCurrency(totalBudget)} budget
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-brand-primary-soft text-brand-primary flex items-center justify-center shrink-0">
              <Wallet className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Team Utilization
              </p>
              <p className="text-2xl font-semibold font-data text-slate-900 mt-1.5">
                {overallUtilization}%
              </p>
              <p className="text-[11px] text-status-success mt-1">
                Target band: 70–90%
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-status-success-soft text-status-success flex items-center justify-center shrink-0">
              <Activity className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Pending Approvals
              </p>
              <p className="text-2xl font-semibold font-data text-slate-900 mt-1.5">
                {pendingApprovals.length}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Leave, overtime &amp; timesheets
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-brand-secondary-soft text-brand-secondary flex items-center justify-center shrink-0">
              <Clock className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Critical Projects (&gt;85%)
              </p>
              <p className="text-2xl font-semibold font-data text-status-danger mt-1.5">
                {criticalProjects}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Requires budget review
              </p>
            </div>
            <div className="h-9 w-9 rounded-lg bg-status-danger-soft text-status-danger flex items-center justify-center shrink-0">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Grid: Burn Rate Table + Pending Approvals */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2 overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Project Allocation &amp; Labor Burn Rate</CardTitle>
              <CardDescription>
                Live budget consumption across active engagements
              </CardDescription>
            </div>
            <Link
              href="/projects"
              className="text-xs font-medium text-brand-primary hover:underline inline-flex items-center gap-1"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left min-w-[600px]">
              <thead className="bg-slate-50 border-b border-surface-border text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium text-right">Budget</th>
                  <th className="px-4 py-3 font-medium text-right">Actual</th>
                  <th className="px-4 py-3 font-medium">Burn Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-border">
                {INITIAL_PROJECTS.map((p) => (
                  <tr key={p.project_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{p.name}</div>
                      <div className="text-[11px] font-data text-slate-400">
                        {p.project_code} · {p.client_name}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-data text-xs text-slate-700">
                      {formatCurrency(p.allocated_budget)}
                    </td>
                    <td className="px-4 py-3 text-right font-data text-xs text-slate-900">
                      {formatCurrency(p.actual_labor_cost)}
                    </td>
                    <td className="px-4 py-3 w-40">
                      <div className="flex items-center justify-between text-[11px] font-data mb-1">
                        <span className="font-medium text-slate-700">
                          {p.burn_rate_pct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${burnColor(
                            p.burn_rate_pct
                          )}`}
                          style={{
                            width: `${Math.min(100, Math.max(0, p.burn_rate_pct))}%`,
                          }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pending Approvals</CardTitle>
            <CardDescription>Quick-action review queue</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {pendingApprovals.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-xl border border-surface-border bg-slate-50/60 p-3 hover:bg-brand-primary-soft hover:border-blue-200 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="warning">{item.type}</Badge>
                    <span className="text-[11px] font-data text-slate-500">
                      {item.code}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-800 mt-1 truncate">
                    {item.who}
                  </p>
                </div>
                <CalendarClock className="h-4 w-4 text-slate-400 shrink-0" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Weekly Resource Allocation & Utilization Heatmap */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Weekly Resource Allocation Heatmap</CardTitle>
            <CardDescription>
              Green (70–90% healthy) · Amber (91–100% tight) · Red (&gt;100%
              over-allocated)
            </CardDescription>
          </div>
          <Link
            href="/allocations"
            className="text-xs font-medium text-brand-primary hover:underline inline-flex items-center gap-1"
          >
            Manage <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {groupedUtilization.map((item) => (
              <div
                key={item.name}
                className={`rounded-xl border p-3.5 ${heatCellClass(item.pct)}`}
              >
                <p className="text-sm font-semibold truncate">{item.name}</p>
                <p className="text-[11px] opacity-80 truncate">{item.dept}</p>
                <div className="mt-3 flex items-baseline justify-between font-data">
                  <span className="text-lg font-bold">{item.pct}%</span>
                  <span className="text-xs">{item.hours}h / 40h</span>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
