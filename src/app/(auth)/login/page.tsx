"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Mail,
  Lock,
  ArrowRight,
  Users,
  Briefcase,
  UserCog,
  Clock,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/components/layout/AuthContext";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toast";
import type { UserRole } from "@/types/database";

const DEMO_OPTIONS: {
  role: UserRole;
  title: string;
  email: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    role: "employee",
    title: "Employee",
    email: "employee@deltahr.demo",
    desc: "Timesheets, leave & overtime self-service",
    icon: Users,
  },
  {
    role: "manager",
    title: "Manager",
    email: "manager@deltahr.demo",
    desc: "Resource allocation & team approvals",
    icon: Briefcase,
  },
  {
    role: "hr",
    title: "HR Admin",
    email: "hr@deltahr.demo",
    desc: "Full directory, budgeting & audit logs",
    icon: UserCog,
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { loginWithEmail, loginAsDemo, session } = useAuth();
  const { toast } = useToast();

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = React.useState<UserRole | null>(
    null
  );

  React.useEffect(() => {
    if (session) {
      router.replace("/dashboard");
    }
  }, [session, router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setIsSubmitting(true);
    const { error } = await loginWithEmail(email.trim(), password);
    setIsSubmitting(false);

    if (error) {
      toast({
        title: "Sign in failed",
        description: error,
        variant: "error",
      });
      return;
    }

    toast({
      title: "Welcome back",
      description: "Authenticated via Supabase Auth.",
      variant: "success",
    });
    router.push("/dashboard");
  }

  async function handleDemoLogin(role: UserRole) {
    setDemoLoadingRole(role);
    await loginAsDemo(role);
    setDemoLoadingRole(null);
    toast({
      title: `Demo mode: ${role.toUpperCase()}`,
      description: "Signed out of any previous real session for clean isolation.",
      variant: "info",
    });
    router.push("/dashboard");
  }

  return (
    <main className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-canvas">
      {/* Left Brand Panel — Dark Slate Indigo */}
      <section className="relative hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between bg-sidebar text-white p-10 xl:p-14 overflow-hidden">
        {/* Subtle grid pattern */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand-primary/20 blur-3xl"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-brand-primary flex items-center justify-center shadow-lg">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-lg font-semibold tracking-tight leading-none">
              DeltaHR
            </p>
            <p className="text-xs text-slate-400 mt-1">
              HRIS &amp; Project Resource Allocation
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-8 max-w-xl animate-enter">
          <div className="space-y-4">
            <Badge
              variant="secondary"
              className="bg-brand-secondary/15 text-amber-300 border-amber-400/30"
            >
              Enterprise Lite ERP
            </Badge>
            <h1 className="text-3xl xl:text-4xl font-semibold tracking-tight leading-tight text-white">
              Unified workforce operations &amp; project cost control.
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed">
              Built for modern teams with strict PostgreSQL Row Level Security,
              real-time utilization tracking, and immutable HR audit trails.
            </p>
          </div>

          {/* Workflow Preview Card */}
          <div className="rounded-2xl border border-sidebar-border bg-white/[0.04] backdrop-blur-sm p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-medium text-slate-200">
                Active Approval Pipeline
              </span>
              <span className="font-data text-emerald-400">RLS Protected</span>
            </div>
            <div className="space-y-2.5">
              {[
                {
                  code: "LVR-2026-0142",
                  label: "Annual Leave — Raka Pratama",
                  meta: "3 days",
                  status: "Approved",
                  ok: true,
                },
                {
                  code: "OTR-2026-0088",
                  label: "Core Banking Cutover Support",
                  meta: "4.5 hrs",
                  status: "Pending",
                  ok: false,
                },
                {
                  code: "PRJ-2026-0001",
                  label: "Budget Utilization Check",
                  meta: "62.4%",
                  status: "On Track",
                  ok: true,
                },
              ].map((item) => (
                <div
                  key={item.code}
                  className="flex items-center justify-between gap-3 rounded-xl bg-sidebar/70 border border-sidebar-border px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-100 truncate">
                      {item.label}
                    </p>
                    <p className="text-[11px] font-data text-slate-400">
                      {item.code} · {item.meta}
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium shrink-0 ${
                      item.ok
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {item.ok ? (
                      <CheckCircle2 className="h-3 w-3" />
                    ) : (
                      <Clock className="h-3 w-3" />
                    )}
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          © 2026 DeltaHR Systems. Strict role-based access via Supabase Auth.
        </p>
      </section>

      {/* Right Login Panel — Cool Alabaster */}
      <section className="lg:col-span-6 xl:col-span-5 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6 animate-enter">
          {/* Mobile Brand Header */}
          <div className="flex lg:hidden items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-sidebar flex items-center justify-center text-white">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-semibold text-slate-900">DeltaHR</p>
              <p className="text-[11px] text-slate-500">Lite ERP</p>
            </div>
          </div>

          <div className="bg-surface border border-surface-border rounded-2xl shadow-card p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-slate-900">
                Sign in to DeltaHR
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Use your corporate credentials or explore with Quick Demo Access.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="login-email"
                  className="text-xs font-medium text-slate-700"
                >
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.co.id"
                    className="w-full h-10 rounded-lg border border-surface-border bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary transition-colors"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="login-password"
                  className="text-xs font-medium text-slate-700"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full h-10 rounded-lg border border-surface-border bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 focus:border-brand-primary transition-colors"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                isLoading={isSubmitting}
              >
                Sign In
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-surface-border" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                <span className="bg-surface px-2.5 text-slate-400 font-medium">
                  Quick Demo Access
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {DEMO_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const loading = demoLoadingRole === opt.role;
                return (
                  <button
                    key={opt.role}
                    type="button"
                    disabled={demoLoadingRole !== null}
                    onClick={() => handleDemoLogin(opt.role)}
                    className="w-full flex items-center gap-3 rounded-xl border border-surface-border bg-slate-50/70 px-3.5 py-2.5 text-left transition-all hover:bg-brand-primary-soft hover:border-blue-200 disabled:opacity-60"
                  >
                    <div className="h-8 w-8 rounded-lg bg-white border border-surface-border flex items-center justify-center text-brand-primary shrink-0">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-900">
                          {opt.title}
                        </span>
                        <span className="text-[10px] font-data text-slate-500 truncate">
                          {opt.email}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">
                        {opt.desc}
                      </p>
                    </div>
                    <span className="text-[11px] font-medium text-brand-primary shrink-0">
                      {loading ? "Loading..." : "Enter"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
