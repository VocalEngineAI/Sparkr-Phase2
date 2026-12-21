"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { mockBusiness, mockCustomers, type Customer } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { useQueryValue } from "@/lib/query";
import { count, money } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card, Rows } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/Field";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Menu } from "@/components/ui/Menu";
import { Button } from "@/components/ui/Button";
import { Drawer, DetailRow } from "@/components/ui/Drawer";

const SOURCE_LABEL: Record<Customer["source"], string> = { app: "App", nfc: "NFC tap", import: "Imported", influencer: "Influencer code" };
type Filter = "all" | Customer["source"];

// Customer accounts across the customer app. The business side only ever sees counts and
// its own members; this is the one place a person's account can be looked up or paused.
export default function CustomersPage() {
  const { suspended, setSuspended, act } = useAdmin();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useQueryValue("q", setQ);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return mockCustomers.filter((c) => (filter === "all" || c.source === filter) && (!needle || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(needle)));
  }, [q, filter]);

  const selected = mockCustomers.find((c) => c.id === selectedId) ?? null;
  const visits = mockCustomers.reduce((s, c) => s + c.visits, 0);
  const coins = mockCustomers.reduce((s, c) => s + c.coins, 0);
  const optedIn = mockCustomers.filter((c) => c.smsOptIn).length;

  const toggleSuspend = (c: Customer) => {
    const next = !suspended[c.id];
    setSuspended(c.id, next);
    act("people", next ? "Suspended customer account" : "Reactivated customer account", c.name, next ? "error" : "success");
  };

  return (
    <Page title="Customers">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Customers" value={count(mockCustomers.length)} />
        <StatTile label="Visits recorded" value={count(visits)} />
        <StatTile label="Coins held" value={count(coins)} />
        <StatTile label="SMS opted in" value={`${Math.round((optedIn / mockCustomers.length) * 100)}%`} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Tabs<Filter>
          items={[
            { key: "all", label: "All" },
            { key: "app", label: "Joined in app" },
            { key: "nfc", label: "NFC tap" },
            { key: "import", label: "Imported" },
            { key: "influencer", label: "Influencer code" },
          ]}
          value={filter}
          onChange={setFilter}
          className="min-w-0 sm:flex-1"
        />
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email or phone" icon={<Search size={16} />} className="sm:w-80" />
      </div>

      <Card flush>
        {rows.length === 0 ? (
          <EmptyState>No customer matches “{q.trim()}”.</EmptyState>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH sticky>Customer</TH>
                <TH>Phone</TH>
                <TH>Joined</TH>
                <TH className="text-right">Visits</TH>
                <TH className="text-right">Coins</TH>
                <TH>Joined via</TH>
                <TH>Status</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {rows.map((c) => {
                const off = !!suspended[c.id];
                return (
                  <TR key={c.id} onClick={() => setSelectedId(c.id)}>
                    <TD sticky>
                      <div className="flex items-center gap-3">
                        <Avatar name={c.name} />
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{c.name}</p>
                          <p className="truncate text-xs text-slate">{c.email}</p>
                        </div>
                      </div>
                    </TD>
                    <TD className="whitespace-nowrap text-slate">{c.phone}</TD>
                    <TD className="whitespace-nowrap text-slate">{c.joined}</TD>
                    <TD className="text-right font-semibold">{c.visits}</TD>
                    <TD className="text-right font-semibold">{count(c.coins)}</TD>
                    <TD>
                      <Badge label={SOURCE_LABEL[c.source]} tone="neutral" />
                    </TD>
                    <TD>
                      <StatusBadge label={off ? "Suspended" : "Active"} tone={off ? "danger" : "success"} />
                    </TD>
                    <TActions>
                      <Menu
                        items={[
                          { label: "View account", onSelect: () => setSelectedId(c.id) },
                          { label: "Send password reset", onSelect: () => act("people", "Sent password reset", c.name, "info") },
                          { label: off ? "Reactivate" : "Suspend", danger: !off, onSelect: () => toggleSuspend(c) },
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
        sub={selected?.email}
        lead={selected ? <Avatar name={selected.name} size="lg" tone="brand" /> : undefined}
        footer={
          selected ? (
            <>
              <Button variant="secondary" size="compact" onClick={() => act("people", "Sent password reset", selected.name, "info")}>
                Send password reset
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
                <p className="text-lg font-bold leading-6 text-ink">{selected.visits}</p>
                <p className="text-xs text-slate">visits</p>
              </Card>
              <Card tone="tint" className="p-4">
                <p className="text-lg font-bold leading-6 text-ink">{count(selected.coins)}</p>
                <p className="text-xs text-slate">coins</p>
              </Card>
              <Card tone="tint" className="p-4">
                <p className="text-lg font-bold leading-6 text-ink">{money(selected.spend12m)}</p>
                <p className="text-xs text-slate">spent · 12 months</p>
              </Card>
            </div>

            <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Account</p>
            <Rows>
              <DetailRow label="Status" value={<StatusBadge label={suspended[selected.id] ? "Suspended" : "Active"} tone={suspended[selected.id] ? "danger" : "success"} />} />
              <DetailRow label="Phone" value={selected.phone} />
              <DetailRow label="Birthday" value={selected.birthday} />
              <DetailRow label="Joined" value={`${selected.joined} · ${SOURCE_LABEL[selected.source]}`} />
              <DetailRow label="Last visit" value={selected.lastVisit} />
              <DetailRow label="SMS consent" value={selected.smsOptIn ? "Opted in" : "Not opted in"} />
            </Rows>

            <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Memberships</p>
            <Rows>
              <DetailRow label={mockBusiness.name} value={`${count(selected.coins)} coins`} />
            </Rows>

            {selected.note ? (
              <>
                <p className="mb-1 mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-slate">Business note</p>
                <p className="py-2 text-sm text-ink/80">{selected.note}</p>
              </>
            ) : null}
          </>
        ) : null}
      </Drawer>
    </Page>
  );
}
