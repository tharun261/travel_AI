"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { AuthApiError, requestAuth, type AuthUser } from "@/lib/auth-api";
import {
  LanguageProvider,
  useTranslation,
} from "@/lib/translations";

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  error: string | null;
  setUser: (user: AuthUser | null) => void;
  retry: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AppProviders.");
  }
  return context;
}

function AuthenticationProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    requestAuth<AuthUser>("me")
      .then((authenticatedUser) => {
        if (active) {
          setUser(authenticatedUser);
          setError(null);
        }
      })
      .catch((authError: unknown) => {
        if (!active) return;
        if (authError instanceof AuthApiError && authError.status === 401) {
          setUser(null);
          setError(null);
        } else {
          setError(
            authError instanceof Error
              ? authError.message
              : "Could not verify your sign-in.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setLoading(true);
    setAttempt((current) => current + 1);
  }, []);

  const contextValue = useMemo(
    () => ({ user, loading, error, setUser, retry }),
    [user, loading, error, retry],
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

function ProtectedRoutes({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, error, retry } = useAuth();
  const { t } = useTranslation();
  const isLoginPage = pathname === "/login";

  useEffect(() => {
    if (!isLoginPage && !loading && !error && !user) {
      const returnPath =
        window.location.pathname + window.location.search + window.location.hash;
      router.replace(`/login?next=${encodeURIComponent(returnPath)}`);
    }
  }, [error, isLoginPage, loading, router, user]);

  if (isLoginPage) return children;
  if (error) {
    return (
      <main className="ambient-background flex min-h-screen items-center justify-center px-5">
        <section className="max-w-md rounded-2xl border border-[#e5e8e1] bg-white p-7 text-center shadow-lg">
          <h1 className="text-xl font-semibold text-[#303b32]">
            {t("Unable to verify sign-in")}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#657267]">{error}</p>
          <button
            type="button"
            onClick={retry}
            className="mt-5 rounded-xl bg-[#355e4d] px-5 py-3 text-sm font-semibold text-white"
          >
            {t("Try again")}
          </button>
        </section>
      </main>
    );
  }
  if (loading || !user) {
    return (
      <main className="ambient-background flex min-h-screen items-center justify-center">
        <p className="text-sm font-medium text-[#657267]">
          {t("Checking your sign-in…")}
        </p>
      </main>
    );
  }
  return children;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <LanguageProvider>
      <AuthenticationProvider>
        <ProtectedRoutes>{children}</ProtectedRoutes>
      </AuthenticationProvider>
    </LanguageProvider>
  );
}
