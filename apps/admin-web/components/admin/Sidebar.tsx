"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { NAV_GROUPS } from "@/lib/nav";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

// Solid brand-blue column: the Create pill, then the nav groups. Off-canvas drawer below `lg`.
export function Sidebar({ isOpen, onClose }: Props) {
  const pathname = usePathname();
  const router = useRouter();

  const go = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-40 bg-ink/40 lg:hidden" onClick={onClose} aria-hidden="true" />}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] shrink-0 flex-col bg-deep-blue text-white transition-transform duration-200 ease-in-out",
          "lg:static lg:w-[var(--admin-sidebar-w)] lg:max-w-none lg:translate-x-0 lg:rounded-tr-band",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex items-center gap-3 px-5 pb-2 pt-5 lg:hidden">
          <Image src="/images/sparkr-tile.png" alt="" width={40} height={40} className="h-9 w-9 rounded-[10px]" />
          <span className="text-base font-bold">Sparkr Admin</span>
          <button type="button" onClick={onClose} className="ml-auto flex h-10 w-10 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white" aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        <div className="px-5 pb-2 pt-5 lg:pt-6">
          <Menu
            className="w-full"
            align="left"
            trigger={
              <Button variant="onBrand" className="w-full">
                <Plus size={16} /> Create
              </Button>
            }
            items={[
              { label: "New coupon", onSelect: () => go("/coupons?new=1") },
              { label: "New announcement", onSelect: () => go("/announcements?new=1") },
              { label: "Invite staff member", onSelect: () => go("/staff?invite=1") },
            ]}
          />
        </div>

        <nav className="admin-scroll flex-1 overflow-y-auto px-3 pb-6 pt-3">
          {NAV_GROUPS.map((group, gi) => (
            <div key={group.title ?? gi} className={cn(gi > 0 && "mt-5")}>
              {group.title ? <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white/55">{group.title}</p> : null}
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex min-h-10 items-start gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium leading-5 transition-colors",
                        active ? "bg-white/15 font-semibold text-white" : "text-white/80 hover:bg-white/10 hover:text-white"
                      )}
                    >
                      <Icon size={17} className={cn("mt-0.5 shrink-0", active ? "text-white" : "text-white/75")} />
                      <span className="min-w-0 break-words">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
