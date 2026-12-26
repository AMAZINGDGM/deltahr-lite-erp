"use client";

import * as React from "react";
import { Search, ShieldAlert } from "lucide-react";
import { useAuth } from "@/components/layout/AuthContext";
import { isManagerOrHR, ROLE_LABELS } from "@/lib/rbac";
import { formatDate } from "@/lib/utils";
import { readAuditLogs, type LocalAuditEntry } from "@/lib/audit";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

type AuditFilter =
  | "ALL"
  | "PROJECT"
  | "TIMESHEET"
  | "LEAVE"
  | "OVERTIME"
  | "ALLOCATION";

const SEED_LOGS: LocalAuditEntry[] = [
  {
    id: "seed-aud-1",
    actor_name: "Nadia Kusuma",
    actor_role: "manager",
    action: "timesheet.approved",
    table_name: "timesheets",
    record_id: "ts-3",
    summary: "Approved 4h internal sprint planning for Raka Pratama",
    created_at: "2026-12-23T09:15:00Z",
  },
  {
    id: "seed-aud-2",
    actor_name: "Siti Rahmawati",
    actor_role: "hr",
    action: "leave.approved",
    table_name: "leave_requests",
    record_id: "lv-2",
    summary: "Approved LVR-2026-0139 (sick leave, 2 days) for Dimas Wibowo",
    created_at: "2026-12-20T14:30:00Z",
  },
  {
    id: "seed-aud-3",
    actor_name: "Siti Rahmawati",
    actor_role: "hr",
    action: "project.budget_updated",
    table_name: "projects",
    record_id: "prj-1",
    summary: "Confirmed PRJ-2026-0001 allocated budget at Rp 850.000.000",
    created_at: "2026-12-18T11:00:00Z",
  },
  {
    id: "seed-aud-4",
    actor_name: "Nadia Kusuma",
    actor_role: "manager",
    action: "allocation.assigned",
    table_name: "resource_allocations",
    record_id: "al-1",
    summary: "Assigned Raka Pratama (24h/wk, 60%) to PRJ-2026-0001",
    created_at: "2026-12-16T08:45:00Z",
  },
];

const FILTERS: AuditFilter[] = [
  "ALL",
  "PROJECT",
  "TIMESHEET",
  "LEAVE",
  "OVERTIME",
  "ALLOCATION",
];

function matchFilter(tableName: string, filter: AuditFilter): boolean {
  if (filter === "ALL") return true;
  if (filter === "PROJECT") return tableName === "projects";
  if (filter === "TIMESHEET") return tableName === "timesheets";
  if (filter === "LEAVE") return tableName === "leave_requests";
  if (filter === "OVERTIME") return tableName === "overtime_requests";
  if (filter === "ALLOCATION") return tableName === "resource_allocations";
  return true;
}

export default function AuditLogsPage() {
  const { session } = useAuth();
  const canView = isManagerOrHR(session?.role);

  const [logs, setLogs] = React.useState<LocalAuditEntry[]>(SEED_LOGS);
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<AuditFilter>("ALL");

  React.useEffect(() => {
    const local = readAuditLogs();
    if (local.length > 0) {
      setLogs([...local, ...SEED_LOGS]);
    }
  }, []);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter((entry) => {
      const okFilter = matchFilter(entry.table_name, filter);
      const okSearch =
        !q ||
        entry.actor_name.toLowerCase().includes(q) ||
        entry.action.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q);
      return okFilter && okSearch;
    });
  }, [logs, search, filter]);

  if (!canView) {
    return (
      <section className="max-w-lg mx-auto py-16 text-center space-y-3 animate-enter">
        <div className="h-12 w-12 rounded-2xl bg-status-danger-soft text-status-danger mx-auto flex items-center justify-center">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900">Access Denied</h1>
        <p className="text-sm text-slate-500">
          Audit Logs are restricted to Manager and HR Admin roles for compliance.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-6 animate-enter">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Audit Logs</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Immutable, append-only compliance trail across all DeltaHR modules.
        </p>
      </div>

      <Card className="p-4 space-y-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search actor, action, or notes..."
            className="w-full h-10 rounded-lg border border-surface-border bg-white pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                filter === f
                  ? "bg-brand-primary text-white border-brand-primary"
                  : "bg-white text-slate-600 border-surface-border hover:bg-slate-50"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left min-w-[720px]">
            <thead className="bg-slate-50 border-b border-surface-border text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Timestamp</th>
                <th className="px-4 py-3 font-medium">Actor</th>
                <th className="px-4 py-3 font-medium">Action</th>
                <th className="px-4 py-3 font-medium">Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-data text-xs text-slate-600 whitespace-nowrap">
                    {formatDate(entry.created_at, "datetime")}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-medium text-slate-900">
                      {entry.actor_name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {ROLE_LABELS[entry.actor_role]}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={
                        entry.action.includes("rejected")
                          ? "danger"
                          : entry.action.includes("approved")
                          ? "success"
                          : "primary"
                      }
                      className="font-data"
                    >
                      {entry.action}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{entry.summary}</td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={4}
                    className="px-4 py-8 text-center text-sm text-slate-500"
                  >
                    No audit entries match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </section>
  );
}
