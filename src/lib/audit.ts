import type { UserRole } from "@/types/database";

export interface LocalAuditEntry {
  id: string;
  actor_name: string;
  actor_role: UserRole;
  action: string;
  table_name: string;
  record_id: string;
  summary: string;
  created_at: string;
}

const AUDIT_STORAGE_KEY = "deltahr_audit_logs";

export function appendAuditLog(
  entry: Omit<LocalAuditEntry, "id" | "created_at">
): LocalAuditEntry {
  const full: LocalAuditEntry = {
    ...entry,
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    created_at: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      const existing = readAuditLogs();
      window.localStorage.setItem(
        AUDIT_STORAGE_KEY,
        JSON.stringify([full, ...existing])
      );
    } catch {
      // Ignore storage quota/access errors.
    }
  }

  return full;
}

export function readAuditLogs(): LocalAuditEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalAuditEntry[]) : [];
  } catch {
    return [];
  }
}
