"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut, Menu } from "lucide-react";
import { useAuth, type AdminUser } from "@/lib/auth-context";

type Props = {
  admin: AdminUser;
  onMenuClick: () => void;
};

function initialsOf(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function TopBar({ admin, onMenuClick }: Props) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const handleLogout = () => {
    signOut();
    router.push("/login");
  };

  return (
    <header className="admin-topbar-h flex shrink-0 items-center gap-3 border-b border-subtle bg-card px-4 sm:gap-4 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={onMenuClick}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-subtle text-secondary hover:text-primary lg:hidden"
        aria-label="Open menu"
      >
        <Menu size={20} />
      </button>

      <div className="ml-auto flex items-center gap-2 sm:gap-4">
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsUserMenuOpen((open) => !open)}
            className="flex min-h-11 items-center gap-2"
            aria-haspopup="menu"
            aria-expanded={isUserMenuOpen}
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-blue text-xs font-bold text-white">{initialsOf(admin.name)}</span>
            <span className="hidden text-sm font-semibold text-primary sm:inline">{admin.name}</span>
            <ChevronDown size={16} className="hidden text-secondary sm:inline" />
          </button>

          {isUserMenuOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsUserMenuOpen(false)} aria-hidden="true" />
              <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-subtle bg-card p-2 shadow-lg">
                <div className="border-b border-subtle px-3 py-2">
                  <p className="truncate text-sm font-semibold text-primary">{admin.name}</p>
                  <p className="truncate text-xs text-secondary">{admin.email}</p>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-sm font-semibold text-danger hover:bg-danger/10"
                >
                  <LogOut size={16} />
                  Log out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
