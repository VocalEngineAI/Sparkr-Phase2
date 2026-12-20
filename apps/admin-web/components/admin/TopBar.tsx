"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Menu as MenuIcon, Search } from "lucide-react";
import { mockCreator, mockCreatorCampaigns, mockInfluencerApplications, mockInfluencerDirectory, mockPlaces } from "@sparkr/shared";
import { cn } from "@/lib/cn";
import { NAV_ITEMS } from "@/lib/nav";
import { useAttention } from "@/lib/admin-context";
import { useAuth, type AdminUser } from "@/lib/auth-context";
import { Avatar } from "@/components/ui/Avatar";

type Props = {
  admin: AdminUser;
  onMenuClick: () => void;
};

type Hit = { id: string; label: string; meta: string; href: string; group: "Pages" | "Businesses" | "Influencers" | "Campaigns"; keywords?: string };

// Everything the search pill can jump to. Pages match on label, blurb and keywords; records
// open their list page with the search box pre-filled (`?q=`).
const RAW: Hit[] = [
  ...NAV_ITEMS.map((n) => ({ id: n.href, label: n.label, meta: n.blurb, href: n.href, group: "Pages" as const, keywords: [n.label, n.blurb, ...(n.keywords ?? [])].join(" ") })),
  ...mockPlaces.map((p) => ({ id: p.id, label: p.name, meta: `${p.tagline} · ${p.neighborhood}`, href: `/businesses?q=${encodeURIComponent(p.name)}`, group: "Businesses" as const })),
  { id: "creator", label: mockCreator.name, meta: `${mockCreator.handle} · ${mockCreator.title}`, href: `/influencers?q=${encodeURIComponent(mockCreator.name)}`, group: "Influencers" as const },
  ...mockInfluencerDirectory.map((i) => ({ id: i.id, label: i.name, meta: `${i.handle} · ${i.category}`, href: `/influencers?q=${encodeURIComponent(i.name)}`, group: "Influencers" as const })),
  ...mockInfluencerApplications.map((i) => ({ id: i.id, label: i.name, meta: `${i.handle} · ${i.status === "pending" ? "awaiting approval" : i.status}`, href: `/influencers?q=${encodeURIComponent(i.name)}`, group: "Influencers" as const })),
  ...mockCreatorCampaigns.map((c) => ({ id: c.id, label: c.title, meta: `${c.business} · ${c.type === "paid" ? `$${c.payment} paid` : "barter"}`, href: `/campaigns?q=${encodeURIComponent(c.title)}`, group: "Campaigns" as const })),
];
const INDEX = RAW.map((h) => ({ ...h, haystack: `${h.label} ${h.meta} ${h.keywords ?? ""}`.toLowerCase() }));

function Clock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);
  if (!now) return <div className="hidden w-28 lg:block" />;
  return (
    <div className="hidden flex-col items-end leading-tight lg:flex">
      <span className="text-sm font-semibold text-ink">{now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</span>
      <span className="text-xs text-slate">{now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span>
    </div>
  );
}

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return { open, setOpen, ref };
}

const ROUND = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate transition-colors hover:bg-fill hover:text-ink";
const POP = "absolute right-0 top-full z-50 mt-2 overflow-hidden rounded-tile border border-line bg-surface shadow-float";

// A white bar across the whole window: the logo in the sidebar's column, the search pill,
// then clock, bell and the admin's menu.
export function TopBar({ admin, onMenuClick }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const { signOut } = useAuth();
  const attention = useAttention();
  const [query, setQuery] = useState("");
  const search = usePopover();
  const bell = usePopover();
  const user = usePopover();

  useEffect(() => {
    search.setOpen(false);
    bell.setOpen(false);
    user.setOpen(false);
    setQuery("");
    // Close everything when the page changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const hits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return INDEX.filter((h) => h.haystack.includes(q)).slice(0, 8);
  }, [query]);

  const alerts = [
    ...attention.pendingInfluencers.map((a) => ({ id: a.id, title: `${a.name} · ${a.handle}`, meta: "Influencer profile awaiting approval", href: "/approvals" })),
    ...attention.pendingOneTab.map((r) => ({ id: r.id, title: `${r.business} · One-Tab page`, meta: "Awaiting approval", href: "/approvals" })),
    ...attention.openDisputes.map((d) => ({ id: d.id, title: d.reason, meta: `${d.business} · ${d.campaignTitle}`, href: "/disputes" })),
    ...attention.dues.map((d) => ({ id: d.id, title: `${d.campaign} unpaid`, meta: d.hoursLeft <= 0 ? "Past the 72-hour window" : `${d.hoursLeft}h left to pay`, href: "/payments" })),
  ];

  const openHit = (hit: Hit) => {
    search.setOpen(false);
    setQuery("");
    router.push(hit.href);
  };

  return (
    <header className="flex h-[var(--admin-topbar-h)] shrink-0 items-center gap-3 pr-4 sm:pr-6">
      <div className="flex h-full shrink-0 items-center gap-3 pl-4 sm:pl-6 lg:w-[var(--admin-sidebar-w)]">
        <button type="button" onClick={onMenuClick} className={cn(ROUND, "-ml-2 lg:hidden")} aria-label="Open menu">
          <MenuIcon size={20} />
        </button>
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <Image src="/images/sparkr-tile.png" alt="" width={36} height={36} priority className="h-9 w-9 rounded-[10px]" />
          <span className="text-[17px] font-bold tracking-tight text-ink">
            Sparkr <span className="font-medium text-slate">Admin</span>
          </span>
        </Link>
      </div>

      <div ref={search.ref} className="relative hidden min-w-0 flex-1 sm:block sm:max-w-md lg:pl-2">
        <label className="flex h-10 items-center gap-2.5 rounded-full bg-fill px-4 text-sm text-ink focus-within:ring-2 focus-within:ring-deep-blue/30">
          <Search size={17} className="shrink-0 text-slate" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              search.setOpen(true);
            }}
            onFocus={() => search.setOpen(true)}
            onKeyDown={(e) => e.key === "Enter" && hits[0] && openHit(hits[0])}
            placeholder="Search Sparkr…"
            className="w-full min-w-0 bg-transparent placeholder:text-slate/70 focus:outline-none"
            aria-label="Search"
          />
        </label>
        {search.open && query.trim() ? (
          <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-tile border border-line bg-surface shadow-float">
            {hits.length === 0 ? (
              <p className="px-4 py-5 text-sm text-slate">Nothing matches “{query.trim()}”.</p>
            ) : (
              <ul className="max-h-[60vh] overflow-y-auto py-1.5">
                {hits.map((h) => (
                  <li key={`${h.group}-${h.id}`}>
                    <button type="button" onClick={() => openHit(h)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-fill">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{h.label}</span>
                        <span className="block truncate text-xs text-slate">{h.meta}</span>
                      </span>
                      <span className="shrink-0 rounded-full bg-fill px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-slate">{h.group}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-3">
        <Clock />

        <div ref={bell.ref} className="relative">
          <button type="button" onClick={() => bell.setOpen((o) => !o)} className={cn(ROUND, "relative")} aria-label={`Needs attention (${attention.total})`} aria-haspopup="menu" aria-expanded={bell.open}>
            <Bell size={19} />
            {attention.total ? <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-coral px-1 text-[10px] font-bold text-white">{attention.total}</span> : null}
          </button>
          {bell.open ? (
            <div role="menu" className={cn(POP, "w-80")}>
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <p className="text-sm font-semibold text-ink">Needs attention</p>
                <span className="text-xs text-slate">{attention.total} open</span>
              </div>
              {alerts.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-slate">You’re all caught up.</p>
              ) : (
                <div className="max-h-[60vh] overflow-y-auto py-1.5">
                  {alerts.map((a) => (
                    <Link key={a.id} href={a.href} role="menuitem" onClick={() => bell.setOpen(false)} className="block px-4 py-2.5 hover:bg-fill">
                      <span className="block truncate text-sm font-semibold text-ink">{a.title}</span>
                      <span className="block truncate text-xs text-slate">{a.meta}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>

        <div ref={user.ref} className="relative">
          <button type="button" onClick={() => user.setOpen((o) => !o)} className="flex h-10 items-center gap-2.5 rounded-full pl-2 pr-1 hover:bg-fill" aria-haspopup="menu" aria-expanded={user.open}>
            <span className="hidden text-sm font-semibold text-ink sm:inline">{admin.name}</span>
            <Avatar name={admin.name} tone="brand" size="sm" />
          </button>
          {user.open ? (
            <div role="menu" className={cn(POP, "w-60 p-1.5")}>
              <div className="border-b border-line px-3 py-2.5">
                <p className="truncate text-sm font-semibold text-ink">{admin.name}</p>
                <p className="truncate text-xs text-slate">{admin.email}</p>
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  signOut();
                  router.push("/login");
                }}
                className="mt-1 flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-semibold text-coral hover:bg-coral-tint"
              >
                <LogOut size={16} />
                Log out
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
