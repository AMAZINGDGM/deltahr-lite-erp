"use client";

import * as React from "react";
import { Menu, Lock } from "lucide-react";
import { useAuth } from "@/components/layout/AuthContext";
import { ROLE_LABELS } from "@/lib/rbac";
import { Badge } from "@/components/ui/Badge";

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function Topbar({ onOpenMobileMenu }: TopbarProps) {
  const { session } = useAuth();

  const roleVariant =
    session?.role === "hr"
      ? "secondary"
      : session?.role === "manager"
      ? "primary"
      : "neutral";

  return (
    <header className="sticky top-0 z-20 h-16 bg-surface/95 backdrop-blur border-b border-surface-border px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-surface-muted hover:text-slate-900 transition-colors"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="hidden sm:block min-w-0">
          <p className="text-xs font-medium text-slate-500">
            DeltaHR Workspace
          </p>
          <p className="text-xs font-data text-slate-400 truncate">
            {session ? session.employeeCode : "Not signed in"}
          </p>
        </div>
      </div>

      {session && (
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-1.5">
            <Badge variant={roleVariant} className="font-medium">
              {!session.isDemo && <Lock className="h-3 w-3 opacity-75" />}
              {ROLE_LABELS[session.role]}
            </Badge>
            {session.isDemo && (
              <Badge variant="warning" className="uppercase tracking-wider text-[10px]">
                Demo
              </Badge>
            )}
          </div>

          <div className="h-6 w-px bg-surface-border hidden sm:block" />

          <div className="flex items-center gap-2.5">
            <div className="text-right hidden sm:block leading-tight">
              <p className="text-sm font-medium text-slate-900">
                {session.fullName}
              </p>
              <p className="text-[11px] text-slate-500">{session.jobTitle}</p>
            </div>
            <div
              title={session.fullName}
              className="h-9 w-9 rounded-full bg-sidebar text-white flex items-center justify-center text-xs font-semibold shrink-0"
            >
              {getInitials(session.fullName)}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
