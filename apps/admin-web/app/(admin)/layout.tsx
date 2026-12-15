"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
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

  return <AdminShell admin={admin}>{children}</AdminShell>;
}
