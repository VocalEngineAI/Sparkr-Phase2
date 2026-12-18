"use client";

import { useState, type ReactNode } from "react";
import { Sidebar } from "@/components/admin/Sidebar";
import { TopBar } from "@/components/admin/TopBar";
import { ToastProvider } from "@/components/ui/Toast";
import type { AdminUser } from "@/lib/auth-context";

type Props = {
  admin: AdminUser;
  children: ReactNode;
};

// Owns the mobile nav-drawer state shared between Sidebar and TopBar's hamburger trigger.
// Same structure as the other Sparkr admin product's AdminShell, kept in step deliberately.
export function AdminShell({ admin, children }: Props) {
  const [isNavOpen, setIsNavOpen] = useState(false);

  return (
    <ToastProvider>
      {/* h-screen + overflow-hidden: the shell never grows past the viewport. Any one
          page's content taller than the remaining space scrolls inside `main` only. */}
      <div className="h-screen overflow-hidden bg-app">
        <Sidebar isOpen={isNavOpen} onClose={() => setIsNavOpen(false)} />
        <div className="flex h-full min-h-0 min-w-0 flex-col lg:pl-[var(--admin-sidebar-w)]">
          <TopBar admin={admin} onMenuClick={() => setIsNavOpen(true)} />
          <main className="admin-gutter-x admin-gutter-y min-h-0 flex-1 overflow-y-auto">
            <div className="lg:h-full">{children}</div>
          </main>
          <footer className="shrink-0 border-t border-subtle px-4 py-2 text-center text-xs text-secondary sm:px-6 lg:px-8">
            © {new Date().getFullYear()} Sparkr. All rights reserved.
          </footer>
        </div>
      </div>
    </ToastProvider>
  );
}
