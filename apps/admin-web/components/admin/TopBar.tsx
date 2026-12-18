"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, ChevronDown, LogOut, Menu } from "lucide-react";
import { mockCreator, mockCreatorDisputes, mockOneTab, mockWalletDues } from "@sparkr/shared";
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

// No notification feed exists yet (no backend), so the bell lists what the Overview's
// "needs attention" panel is built from: open disputes, pending approvals, unpaid campaigns.
const ALERTS = [
  ...mockCreatorDisputes.filter((d) => d.status === "open").map((d) => ({ id: d.id, title: d.reason, meta: `${d.business} · dispute`, href: "/disputes" })),
  ...(mockCreator.approval === "pending" ? [{ id: "ap_creator", title: `${mockCreator.name}'s profile`, meta: "Awaiting approval", href: "/approvals" }] : []),
  ...(mockOneTab.status === "in_review" ? [{ id: "ap_onetab", title: "One-Tab page", meta: "Awaiting approval", href: "/approvals" }] : []),
  ...mockWalletDues.map((d) => ({ id: d.id, title: `${d.campaign} unpaid`, meta: d.hoursLeft <= 0 ? "Past the 72-hour window" : `${d.hoursLeft}h left to pay`, href: "/payments" })),
];

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hidden flex-col items-end leading-tight lg:flex">
      <span className="text-sm font-semibold text-primary">{now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
      <span className="text-xs text-secondary">{now.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" })}</span>
    </div>
  );
}

export function TopBar({ admin, onMenuClick }: Props) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isBellOpen, setIsBellOpen] = useState(false);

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
        <Clock />

        <div className="relative">
          <button
            type="button"
            onClick={() => setIsBellOpen((open) => !open)}
            className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-subtle text-secondary hover:text-primary"
            aria-label={`Notifications (${ALERTS.length})`}
            aria-haspopup="menu"
            aria-expanded={isBellOpen}
          >
            <Bell size={20} />
            {ALERTS.length ? (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-blue text-[10px] font-bold text-white">{ALERTS.length}</span>
            ) : null}
          </button>

          {isBellOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsBellOpen(false)} aria-hidden="true" />
              <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-subtle bg-card p-2 shadow-lg">
                <p className="border-b border-subtle px-3 py-2 text-sm font-semibold text-primary">Needs attention</p>
                {ALERTS.length === 0 ? (
                  <p className="py-8 text-center text-sm text-secondary">You&apos;re all caught up.</p>
                ) : (
                  <div className="mt-1 flex flex-col">
                    {ALERTS.map((a) => (
                      <Link
                        key={a.id}
                        href={a.href}
                        role="menuitem"
                        onClick={() => setIsBellOpen(false)}
                        className="flex min-h-11 flex-col justify-center rounded-lg px-3 py-2 hover:bg-app"
                      >
                        <span className="truncate text-sm font-semibold text-primary">{a.title}</span>
                        <span className="truncate text-xs text-secondary">{a.meta}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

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
            <ChevronDown size={16} className="text-secondary" />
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
