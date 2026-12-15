"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

export default function RootPage() {
  const router = useRouter();
  const { admin, ready } = useAuth();

  useEffect(() => {
    if (!ready) return;
    router.replace(admin ? "/dashboard" : "/login");
  }, [ready, admin, router]);

  return null;
}
