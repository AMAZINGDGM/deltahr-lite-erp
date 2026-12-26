import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant =
  | "neutral"
  | "primary"
  | "secondary"
  | "success"
  | "warning"
  | "danger";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  primary: "bg-brand-primary-soft text-brand-primary border-blue-200",
  secondary: "bg-brand-secondary-soft text-brand-secondary border-amber-200",
  success: "bg-status-success-soft text-status-success border-emerald-200",
  warning: "bg-status-warning-soft text-status-warning border-orange-200",
  danger: "bg-status-danger-soft text-status-danger border-red-200",
};

export function Badge({
  className,
  variant = "neutral",
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-4 whitespace-nowrap",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
