"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarClock,
  Layers,
  Clock,
  Wallet,
  ShieldAlert,
  ShieldCheck,
  LogOut,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/layout/AuthContext";
import { hasPermission, type AppPermission } from "@/lib/rbac";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission: AppPermission;
}

const SIDEBAR_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    permission: "dashboard:view",
  },
  {
    href: "/employees",
    label: "Employee Directory",
    icon: Users,
    permission: "employees:view",
  },
  {
    href: "/leave-overtime",
    label: "Leaves & Overtime",
    icon: CalendarClock,
    permission: "leave:request",
  },
  {
    href: "/allocations",
    label: "Resource Allocation",
    icon: Layers,
    permission: "allocations:view",
  },
  {
    href: "/timesheets",
    label: "Timesheet Entries",
    icon: Clock,
    permission: "timesheets:view_own",
  },
  {
    href: "/projects",
    label: "Project Budgeting",
    icon: Wallet,
    permission: "projects:view",
  },
  {
    href: "/audit-logs",
    label: "Audit Logs",
    icon: ShieldAlert,
    permission: "audit_logs:view",
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, logout } = useAuth();

  const visibleItems = SIDEBAR_ITEMS.filter((item) =>
    session ? hasPermission(session.role, item.permission) : true
  );

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  const content = (
    <div className="flex h-full flex-col bg-sidebar text-slate-200 border-r border-sidebar-border">
      <div className="flex items-center justify-between px-4 h-16 border-b border-sidebar-border shrink-0">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5"
          onClick={onCloseMobile}
        >
          <div className="h-8 w-8 rounded-lg bg-brand-primary flex items-center justify-center text-white shadow-sm">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white leading-tight">
              DeltaHR
            </p>
            <p className="text-[10px] text-slate-400 font-data">LITE ERP v0.2</p>
          </div>
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-sidebar-hover hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-primary text-white shadow-sm"
                  : "text-slate-300 hover:bg-sidebar-hover hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-sidebar-border shrink-0">
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-sidebar-hover hover:text-white transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col">
        {content}
      </aside>

      {/* Mobile / Tablet drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex animate-fade-in">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
