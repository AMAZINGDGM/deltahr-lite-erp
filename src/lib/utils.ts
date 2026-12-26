import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind CSS class names safely.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format a numeric value as Indonesian Rupiah (IDR).
 * Example: formatCurrency(1500000) -> "Rp 1.500.000"
 */
export function formatCurrency(
  amount: number | null | undefined,
  options?: { withDecimals?: boolean }
): string {
  const value = typeof amount === "number" && Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: options?.withDecimals ? 2 : 0,
    maximumFractionDigits: options?.withDecimals ? 2 : 0,
  }).format(value);
}

/**
 * Format a date string or Date object in Indonesian locale.
 * Example: formatDate("2026-12-26") -> "26 Des 2026"
 */
export function formatDate(
  date: string | Date | null | undefined,
  format: "short" | "long" | "datetime" = "short"
): string {
  if (!date) return "-";
  const parsed = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(parsed.getTime())) return "-";

  if (format === "long") {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(parsed);
  }

  if (format === "datetime") {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(parsed);
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function buildDocumentNo(prefix: "LVR" | "OTR" | "PRJ", sequence?: number, year?: number): string {
  const targetYear = year ?? new Date().getFullYear();
  const seq =
    typeof sequence === "number" && sequence >= 0
      ? Math.floor(sequence)
      : Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${targetYear}-${String(seq).padStart(4, "0")}`;
}

/** Generate Leave Request document number: LVR-YYYY-XXXX */
export function generateLeaveDocNo(sequence?: number, year?: number): string {
  return buildDocumentNo("LVR", sequence, year);
}

/** Generate Overtime Request document number: OTR-YYYY-XXXX */
export function generateOvertimeDocNo(sequence?: number, year?: number): string {
  return buildDocumentNo("OTR", sequence, year);
}

/** Generate Project code: PRJ-YYYY-XXXX */
export function generateProjectCode(sequence?: number, year?: number): string {
  return buildDocumentNo("PRJ", sequence, year);
}
