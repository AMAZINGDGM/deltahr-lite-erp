"use client";

import * as React from "react";
import type { Session as SupabaseSession } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/types/database";

export const DEMO_STORAGE_KEY = "deltahr_demo_session";

export interface AuthSession {
  userId: string;
  email: string;
  fullName: string;
  employeeCode: string;
  jobTitle: string;
  role: UserRole;
  isDemo: boolean;
}

const DEMO_USERS: Record<UserRole, AuthSession> = {
  employee: {
    userId: "demo-employee-001",
    email: "employee@deltahr.demo",
    fullName: "Raka Pratama",
    employeeCode: "EMP-2026-0104",
    jobTitle: "Senior Software Engineer",
    role: "employee",
    isDemo: true,
  },
  manager: {
    userId: "demo-manager-001",
    email: "manager@deltahr.demo",
    fullName: "Nadia Kusuma",
    employeeCode: "EMP-2026-0042",
    jobTitle: "Engineering Manager",
    role: "manager",
    isDemo: true,
  },
  hr: {
    userId: "demo-hr-001",
    email: "hr@deltahr.demo",
    fullName: "Siti Rahmawati",
    employeeCode: "EMP-2026-0007",
    jobTitle: "Head of People Operations",
    role: "hr",
    isDemo: true,
  },
};

interface AuthContextValue {
  session: AuthSession | null;
  isLoading: boolean;
  loginWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  loginAsDemo: (role: UserRole) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

function clearDemoStorage() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}

function readDemoStorage(): AuthSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      parsed &&
      parsed.isDemo === true &&
      (parsed.role === "employee" || parsed.role === "manager" || parsed.role === "hr")
    ) {
      return DEMO_USERS[parsed.role];
    }
    return null;
  } catch {
    return null;
  }
}

function writeDemoStorage(session: AuthSession) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage access errors.
  }
}

function getSafeSupabaseClient() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return null;
  }
  return createClient();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);

  const syncSupabaseSession = React.useCallback(
    async (supaSession: SupabaseSession | null) => {
      if (!supaSession?.user) {
        return false;
      }

      // Immediately clear any lingering demo session on real auth login.
      clearDemoStorage();

      const supabase = getSafeSupabaseClient();
      const fallbackName =
        (supaSession.user.user_metadata?.full_name as string | undefined) ??
        supaSession.user.email?.split("@")[0] ??
        "User";

      if (!supabase) {
        setSession({
          userId: supaSession.user.id,
          email: supaSession.user.email ?? "",
          fullName: fallbackName,
          employeeCode: "EMP-SYNC",
          jobTitle: "Staff",
          role: "employee",
          isDemo: false,
        });
        return true;
      }

      // Single source of truth: public.profiles.role
      const { data: profile } = await supabase
        .from("profiles")
        .select("employee_code, full_name, email, role, job_title")
        .eq("id", supaSession.user.id)
        .single<{
          employee_code: string;
          full_name: string;
          email: string;
          role: UserRole;
          job_title: string | null;
        }>();

      setSession({
        userId: supaSession.user.id,
        email: profile?.email ?? supaSession.user.email ?? "",
        fullName: profile?.full_name ?? fallbackName,
        employeeCode: profile?.employee_code ?? "EMP-PENDING",
        jobTitle: profile?.job_title ?? "Team Member",
        role: profile?.role ?? "employee",
        isDemo: false,
      });

      return true;
    },
    []
  );

  React.useEffect(() => {
    let mounted = true;
    const supabase = getSafeSupabaseClient();

    async function bootstrap() {
      if (supabase) {
        const {
          data: { session: currentSupaSession },
        } = await supabase.auth.getSession();

        if (!mounted) return;

        if (currentSupaSession?.user) {
          await syncSupabaseSession(currentSupaSession);
          if (mounted) setIsLoading(false);
          return;
        }
      }

      const demo = readDemoStorage();
      if (mounted) {
        setSession(demo);
        setIsLoading(false);
      }
    }

    bootstrap();

    if (!supabase) {
      return () => {
        mounted = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;

      if (event === "SIGNED_OUT") {
        clearDemoStorage();
        setSession(null);
        return;
      }

      if (nextSession?.user) {
        await syncSupabaseSession(nextSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncSupabaseSession]);

  const loginWithEmail = React.useCallback(
    async (email: string, password: string): Promise<{ error: string | null }> => {
      const supabase = getSafeSupabaseClient();
      if (!supabase) {
        return {
          error:
            "Supabase environment variables are not configured. Use Quick Demo Access to preview.",
        };
      }

      clearDemoStorage();

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        return { error: error.message };
      }

      await syncSupabaseSession(data.session);
      return { error: null };
    },
    [syncSupabaseSession]
  );

  const loginAsDemo = React.useCallback(async (role: UserRole) => {
    const supabase = getSafeSupabaseClient();
    // ALWAYS sign out any real Supabase session first so nothing lingers behind the scenes.
    if (supabase) {
      await supabase.auth.signOut();
    }

    const demoSession = DEMO_USERS[role];
    writeDemoStorage(demoSession);
    setSession(demoSession);
  }, []);

  const logout = React.useCallback(async () => {
    const supabase = getSafeSupabaseClient();
    clearDemoStorage();
    setSession(null);
    if (supabase) {
      await supabase.auth.signOut();
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ session, isLoading, loginWithEmail, loginAsDemo, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
