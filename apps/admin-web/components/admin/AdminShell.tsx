"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "@/components/admin/Sidebar";
import { TopBar } from "@/components/admin/TopBar";
import type { AdminUser } from "@/lib/auth-context";

type Props = {
  admin: AdminUser;
  children: ReactNode;
};

// The reference's frame: a white top bar across the whole window with the logo in its left
// corner, and under it the solid blue sidebar (rounded where it meets the white) beside the
// white page. The shell never grows past the viewport — only `main` scrolls.
export function AdminShell({ admin, children }: Props) {
  const [isNavOpen, setIsNavOpen] = useState(false);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-page">
      <TopBar admin={admin} onMenuClick={() => setIsNavOpen(true)} />
      <div className="flex min-h-0 flex-1">
        <Sidebar isOpen={isNavOpen} onClose={() => setIsNavOpen(false)} />
        <main className="admin-scroll admin-gutter-x admin-gutter-y min-h-0 min-w-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
