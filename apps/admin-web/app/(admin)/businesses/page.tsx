"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { mockBusiness, mockOneTabRequests, mockPlaces, type BusinessCategory, type Place } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { useQueryValue } from "@/lib/query";
import { CATEGORY_LABEL, compact, count, money } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/Field";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Menu } from "@/components/ui/Menu";
import { Button } from "@/components/ui/Button";
import { Drawer, DetailRow } from "@/components/ui/Drawer";
import { Rows } from "@/components/ui/Card";
import { MessageModal } from "@/components/ui/Modal";

// Account-side facts the customer-facing Place record doesn't carry (wallet, Stripe, join
// date). Tang Sushie's come from the business mocks; the rest are fixed demo values in
// mockPlaces order, so the list reads the same every time. The last 15 are the businesses
// that only exist because the influencer side's campaigns/promo events/payouts/disputes
// name them (mocks/influencer.ts) — kept here so they also show up as real businesses.
// Harbor Spa, Bistro 22, Taco Loco, Glow Nail Studio, Kopi Kopi, Noodle House, Smoke &
// Barrel, Ramen Ichi, Luxe Lash & Nails, Matcha Lab, Seoul Bowl, Serenity Day Spa, Golden
// Dumpling, Café Bloom, Pho Saigon — 15 values each, in that order.
const WALLET = [
  mockBusiness.walletBalance, 320, 0, 760, 95, 1240, 410, 0, 530,
  180, 920, 60, 0, 310, 740, 1480, 0, 95, 0, 210, 0, 40, 0, 150,
];
const STRIPE = [
  mockBusiness.payoutsConnected, true, false, true, true, true, false, true, false,
  true, true, false, true, false, true, true, false, false, true, false, false, false, false, false,
];
const JOINED = [
  "Aug 2026", "Sep 2026", "Sep 2026", "Oct 2026", "Oct 2026", "Oct 2026", "Nov 2026", "Nov 2026", "Dec 2026",
  "Oct 2026", "Sep 2026", "Nov 2026", "Dec 2026", "Nov 2026", "Oct 2026", "Nov 2026", "Dec 2026", "Dec 2026", "Sep 2026", "Dec 2026", "Nov 2026", "Oct 2026", "Aug 2026", "Nov 2026",
];

type Row = Place & { wallet: number; stripe: boolean; joined: string; members: number };

const ROWS: Row[] = mockPlaces.map((p, i) => ({
  ...p,
  wallet: WALLET[i] ?? 0,
  stripe: STRIPE[i] ?? false,
  joined: JOINED[i] ?? "Dec 2026",
  members: i === 0 ? mockBusiness.memberCount : Math.round(p.followers * 0.62),
}));

type Filter = "all" | BusinessCategory;

export default function BusinessesPage() {
  const { suspended, setSuspended, act } = useAdmin();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [messaging, setMessaging] = useState<Row | null>(null);
  useQueryValue("q", setQ);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return ROWS.filter((r) => (filter === "all" || r.category === filter) && (!needle || `${r.name} ${r.tagline} ${r.neighborhood} ${r.city}`.toLowerCase().includes(needle)));
  }, [q, filter]);

  const selected = ROWS.find((r) => r.id === selectedId) ?? null;
  const connected = ROWS.filter((r) => r.stripe).length;
  const suspendedCount = ROWS.filter((r) => suspended[r.id]).length;
  const wallets = ROWS.reduce((s, r) => s + r.wallet, 0);

  const toggleSuspend = (r: Row) => {
    const next = !suspended[r.id];
    setSuspended(r.id, next);
    act("people", next ? "Suspended business" : "Reactivated business", r.name, next ? "error" : "success");
  };

  const oneTabFor = (r: Row) => mockOneTabRequests.find((o) => o.business === r.name);

  return (
    <Page title="Businesses">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Businesses" value={ROWS.length} />
        <StatTile label="Stripe connected" value={`${connected} / ${ROWS.length}`} />
        <StatTile label="Wallet balances" value={money(wallets)} />
        <StatTile label="Suspended" value={suspendedCount} tone={suspendedCount ? "coral" : "white"} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Tabs<Filter>
          items={[
            { key: "all", label: "All", count: ROWS.length },
            { key: "restaurant", label: "Restaurants" },
            { key: "nail_salon", label: "Nail salons" },
            { key: "spa", label: "Spas" },
          ]}
          value={filter}
          onChange={setFilter}
          className="min-w-0 sm:flex-1"
        />
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search businesses" icon={<Search size={16} />} className="sm:w-72" />
      </div>

      <Card flush>
        {rows.length === 0 ? (
          <EmptyState>No business matches “{q.trim()}”.</EmptyState>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH sticky>Business</TH>
                <TH>Category</TH>
                <TH>Area</TH>
                <TH className="text-right">Members</TH>
                <TH>Stripe</TH>
                <TH className="text-right">Wallet</TH>
                <TH>Status</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {rows.map((r) => {
                const off = !!suspended[r.id];
                return (
                  <TR key={r.id} onClick={() => setSelectedId(r.id)}>
                    <TD sticky>
                      <div className="flex items-center gap-3">
                        <Avatar name={r.name} src={r.logo} square />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{r.name}</p>
                          <p className="truncate text-xs text-slate">{r.tagline}</p>
                        </div>
                      </div>
                    </TD>
                    <TD>
                      <Badge label={CATEGORY_LABEL[r.category]} tone="info" />
                    </TD>
                    <TD className="text-slate">{r.neighborhood}</TD>
                    <TD className="text-right font-semibold">{count(r.members)}</TD>
                    <TD>
                      <StatusBadge label={r.stripe ? "Connected" : "Not connected"} tone={r.stripe ? "success" : "neutral"} />
                    </TD>
                    <TD className="text-right font-semibold">{money(r.wallet)}</TD>
                    <TD>
                      <StatusBadge label={off ? "Suspended" : "Active"} tone={off ? "danger" : "success"} />
                    </TD>
                    <TActions>
                      <Menu
                        items={[
                          { label: "View details", onSelect: () => setSelectedId(r.id) },
                          { label: "Message owner", onSelect: () => setMessaging(r) },
                          { label: off ? "Reactivate" : "Suspend", onSelect: () => toggleSuspend(r), danger: !off },
                        ]}
                      />
                    </TActions>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>

      <Drawer
        open={!!selected}
        onClose={() => setSelectedId(null)}
        title={selected?.name ?? ""}
        sub={selected ? `${selected.tagline} · ${selected.neighborhood}` : undefined}
        lead={selected ? <Avatar name={selected.name} src={selected.logo} square size="lg" /> : undefined}
        footer={
          selected ? (
            <>
              <Button variant="secondary" size="compact" onClick={() => setMessaging(selected)}>
                Message owner
              </Button>
              <Button variant={suspended[selected.id] ? "success" : "softDanger"} size="compact" onClick={() => toggleSuspend(selected)}>
                {suspended[selected.id] ? "Reactivate" : "Suspend"}
              </Button>
            </>
          ) : undefined
        }
      >
        {selected ? (
          <>
            <div className="grid grid-cols-3 gap-3">
              <Card tone="tint" className="p-4">
                <p className="text-lg font-bold leading-6 text-ink">{compact(selected.followers)}</p>
                <p className="text-xs text-slate">followers</p>
              </Card>
              <Card tone="tint" className="p-4">
                <p className="text-lg font-bold leading-6 text-ink">{compact(selected.checkIns30d)}</p>
                <p className="text-xs text-slate">check-ins · 30d</p>
              </Card>
              <Card tone="tint" className="p-4">
                <p className="text-lg font-bold leading-6 text-ink">{money(selected.wallet)}</p>
                <p className="text-xs text-slate">wallet</p>
              </Card>
            </div>

            <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Account</p>
            <Rows>
              <DetailRow label="Status" value={<StatusBadge label={suspended[selected.id] ? "Suspended" : "Active"} tone={suspended[selected.id] ? "danger" : "success"} />} />
              <DetailRow label="On Sparkr since" value={selected.joined} />
              {selected.id === mockPlaces[0].id ? <DetailRow label="Owner" value={`${mockBusiness.ownerName} · ${mockBusiness.ownerEmail}`} /> : null}
              <DetailRow label="Stripe Connect" value={selected.stripe ? "Connected" : "Not connected"} />
              <DetailRow label="One-Tab page" value={oneTabFor(selected) ? (oneTabFor(selected)?.status === "live" ? "Live" : "Requested") : "Not requested"} />
              <DetailRow label="Members" value={count(selected.members)} />
            </Rows>

            <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Profile</p>
            <Rows>
              <DetailRow label="Category" value={CATEGORY_LABEL[selected.category]} />
              <DetailRow label="Address" value={selected.address} />
              <DetailRow label="Phone" value={selected.phone} />
              <DetailRow label="Email" value={selected.email} />
              <DetailRow label="Website" value={selected.website} />
              <DetailRow label="Price range" value={selected.priceRange} />
            </Rows>

            <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Features in use</p>
            <div className="flex flex-wrap gap-2 py-2">
              <Badge label={`Coins · ${selected.coinRatePct}% back`} tone="success" />
              {selected.reservations ? <Badge label="Reservations" tone="info" /> : null}
              {selected.waitlist ? <Badge label="Waitlist" tone="info" /> : null}
              {selected.deposit ? <Badge label={`Deposits from ${selected.deposit.fromParty}`} tone="info" /> : null}
              {selected.specialReservations ? <Badge label="Special reservations" tone="gold" /> : null}
              {selected.topUpEnabled ? <Badge label="Wallet top-ups" tone="gold" /> : null}
              {selected.giftCardAmounts.length ? <Badge label={`Gift cards · ${selected.giftCardAmounts.map((a) => `$${a}`).join(" / ")}`} tone="gold" /> : null}
              {selected.sponsored ? <Badge label="Sponsored spot" tone="warning" /> : null}
            </div>
          </>
        ) : null}
      </Drawer>

      <MessageModal
        open={!!messaging}
        onClose={() => setMessaging(null)}
        to={messaging?.name ?? ""}
        onSend={(message) => act("people", "Messaged owner", `${messaging?.name} · “${message}”`, "info")}
      />
    </Page>
  );
}
