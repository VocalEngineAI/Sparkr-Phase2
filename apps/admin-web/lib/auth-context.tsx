"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

// Mocked staff auth — same approach as the mobile apps' AuthContext (role held in state,
// no real backend yet). Persisted to localStorage only so a page refresh in the browser
// doesn't bounce the admin back to /login every time; this is not a security boundary.
export type AdminUser = { name: string; email: string };

type AuthContextValue = {
  admin: AdminUser | null;
  /** False until the stored session has been read, so pages can avoid a sign-in flash. */
  ready: boolean;
  signIn: (admin: AdminUser) => void;
  signOut: () => void;
};

const STORAGE_KEY = "sparkr-admin-auth";
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setAdmin(JSON.parse(raw));
    } catch {
      // Ignore a corrupt/blocked storage read — just stay signed out.
    }
    setReady(true);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      admin,
      ready,
      signIn: (a) => {
        setAdmin(a);
        try {
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
        } catch {
          // Mock session only — fine to drop on write failure.
        }
      },
      signOut: () => {
        setAdmin(null);
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Nothing to clean up if storage isn't available.
        }
      },
    }),
    [admin, ready]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
