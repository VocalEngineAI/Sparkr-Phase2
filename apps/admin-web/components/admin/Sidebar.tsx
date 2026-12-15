"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AlertTriangle, BarChart3, LayoutDashboard, Megaphone, Receipt, ShieldAlert, SlidersHorizontal, Sparkles, Ticket, X } from "lucide-react";
import { cn } from "@/lib/cn";

// Phase 3 build order (docs/10-frontend-phase-plan.md): Overview → Approvals →
// Disputes/Moderation → Coupon Generator → Payments & Fees → Reports →
// Announcement/Featured Marketing managers. Feature Control sits right under Overview —
// it's the "every feature, managed from admin" control surface the rest of the panel serves.
const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/features", label: "Feature Control", icon: SlidersHorizontal },
  { href: "/approvals", label: "Approvals", icon: ShieldAlert },
  { href: "/disputes", label: "Disputes & Moderation", icon: AlertTriangle },
  { href: "/coupons", label: "Coupons", icon: Ticket },
  { href: "/payments", label: "Payments & Fees", icon: Receipt },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/announcements", label: "Announcements", icon: Megaphone },
  { href: "/featured", label: "Featured Marketing", icon: Sparkles },
];

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

// Pinned to the viewport at every breakpoint (`fixed`) so it never scrolls away — off-canvas
// drawer below `lg` (1024px), always visible (fluid width via --admin-sidebar-w) at `lg` and
// above. The content column gets a matching offset (see AdminShell). Same structure as the
// other Sparkr admin product's Sidebar, kept in step deliberately — see globals.css.
export function Sidebar({ isOpen, onClose }: Props) {
  const pathname = usePathname();

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={onClose} aria-hidden="true" />}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex h-screen w-64 shrink-0 flex-col overflow-hidden bg-brand-navy transition-transform duration-200 ease-in-out",
          "lg:w-[var(--admin-sidebar-w)] lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="admin-topbar-h relative flex shrink-0 items-center gap-2 bg-card px-4">
          <Image src="/images/sparkr-tile.png" alt="" width={32} height={32} priority className="h-8 w-8 rounded-lg" />
          <span className="font-bold text-primary">Sparkr Admin</span>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-secondary hover:bg-black/5 hover:text-primary lg:hidden"
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="admin-gutter-y flex flex-1 flex-col overflow-y-auto px-4">
          <nav className="mt-2 flex flex-1 flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive ? "bg-brand-blue text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <Icon size={18} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
