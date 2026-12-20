"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { AdminProvider } from "@/lib/admin-context";
import { ToastProvider } from "@/components/ui/Toast";
import { AdminShell } from "@/components/admin/AdminShell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { admin, ready } = useAuth();

  useEffect(() => {
    if (ready && !admin) router.replace("/login");
  }, [ready, admin, router]);

  // Nothing rendered until the stored mock session has been read, and nothing rendered
  // for an instant after a sign-out either — both avoid a flash of the shell before the
  // redirect above takes effect.
  if (!ready || !admin) return null;

  // This layout persists across page changes, so the shared admin state (queues, audit
  // log, suspensions) survives navigating between pages.
  return (
    <ToastProvider>
      <AdminProvider>
        <AdminShell admin={admin}>{children}</AdminShell>
      </AdminProvider>
    </ToastProvider>
  );
}
