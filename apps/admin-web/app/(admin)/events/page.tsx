"use client";

/* eslint-disable @next/next/no-img-element */
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { mockPlaceEvents, mockPlaces, type PlaceEvent } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { count, daysUntil, fmtDate, money } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { StatusBadge, type Tone } from "@/components/ui/Badge";
import { Tabs } from "@/components/ui/Tabs";
import { SearchInput } from "@/components/ui/Field";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { Menu } from "@/components/ui/Menu";
import { ConfirmModal, MessageModal } from "@/components/ui/Modal";
import { ProgressBar } from "@/components/ui/ProgressBar";

const TICKET_FEE = 0.1;

type Tab = "upcoming" | "past" | "all";
type Status = "on_sale" | "sold_out" | "past" | "cancelled";
const STATUS: Record<Status, { label: string; tone: Tone }> = {
  on_sale: { label: "On sale", tone: "success" },
  sold_out: { label: "Sold out", tone: "info" },
  past: { label: "Past", tone: "neutral" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

type Row = PlaceEvent & { business: string; sold: number; gross: number; fee: number };

const ROWS: Row[] = mockPlaceEvents.map((e) => {
  const sold = e.ticketsTotal - e.ticketsLeft;
  const gross = sold * e.price;
  return { ...e, business: mockPlaces.find((p) => p.id === e.placeId)?.name ?? "—", sold, gross, fee: Math.round(gross * TICKET_FEE * 100) / 100 };
});

function fmtTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

// Events & tickets from the platform's side (docs/07): every event on sale across every
// business, how many tickets have gone, and Sparkr's 10% of each sale. Cancelling here
// is the moderation action; refunds stay between the business and its customers.
export default function EventsPage() {
  const { act, sendMessage } = useAdmin();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [q, setQ] = useState("");
  const [cancelled, setCancelled] = useState<Record<string, boolean>>({});
  const [cancelling, setCancelling] = useState<Row | null>(null);
  const [messaging, setMessaging] = useState<Row | null>(null);

  const statusOf = (r: Row): Status => (cancelled[r.id] ? "cancelled" : daysUntil(r.date) < 0 ? "past" : r.ticketsLeft === 0 ? "sold_out" : "on_sale");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return ROWS.filter((r) => {
      const past = daysUntil(r.date) < 0;
      const inTab = tab === "all" || (tab === "past" ? past : !past);
      return inTab && (!needle || `${r.title} ${r.business} ${r.venue}`.toLowerCase().includes(needle));
    }).sort((a, b) => (tab === "past" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  }, [q, tab]);

  const upcoming = ROWS.filter((r) => daysUntil(r.date) >= 0 && !cancelled[r.id]);
  const sold = ROWS.reduce((s, r) => s + r.sold, 0);
  const gross = ROWS.reduce((s, r) => s + r.gross, 0);
  const fees = ROWS.reduce((s, r) => s + r.fee, 0);

  const confirmCancel = () => {
    if (!cancelling) return;
    setCancelled((m) => ({ ...m, [cancelling.id]: true }));
    act("content", "Cancelled event", `${cancelling.title} · ${cancelling.business}`, "error");
  };

  return (
    <Page title="Events & Tickets">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="On sale" value={upcoming.length} />
        <StatTile label="Tickets sold" value={count(sold)} />
        <StatTile label="Gross ticket sales" value={money(gross)} />
        <StatTile label="Sparkr's 10%" value={money(fees)} tone="gold" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <Tabs<Tab>
          items={[
            { key: "upcoming", label: "Upcoming", count: ROWS.filter((r) => daysUntil(r.date) >= 0).length },
            { key: "past", label: "Past", count: ROWS.filter((r) => daysUntil(r.date) < 0).length },
            { key: "all", label: "All" },
          ]}
          value={tab}
          onChange={setTab}
          className="sm:flex-1"
        />
        <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events or businesses" icon={<Search size={16} />} className="sm:w-72" />
      </div>

      <Card flush>
        {rows.length === 0 ? (
          <EmptyState>No events here{q.trim() ? ` match “${q.trim()}”` : ""}.</EmptyState>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH sticky>Event</TH>
                <TH>When</TH>
                <TH>Tickets</TH>
                <TH className="text-right">Price</TH>
                <TH className="text-right">Gross</TH>
                <TH className="text-right">Sparkr 10%</TH>
                <TH>Status</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {rows.map((r) => {
                const s = statusOf(r);
                return (
                  <TR key={r.id}>
                    <TD sticky>
                      <div className="flex items-center gap-3">
                        <img src={r.cover} alt="" className="h-11 w-14 shrink-0 rounded-[10px] object-cover" />
                        <div className="min-w-0">
                          <p className="max-w-xs truncate font-semibold">{r.title}</p>
                          <p className="truncate text-xs text-slate">
                            {r.business} · {r.venue}
                          </p>
                        </div>
                      </div>
                    </TD>
                    <TD className="whitespace-nowrap">
                      {fmtDate(r.date, false)} · {fmtTime(r.startTime)}
                    </TD>
                    <TD>
                      <div className="w-28">
                        <p className="text-xs font-semibold text-ink">
                          {r.sold} / {r.ticketsTotal}
                        </p>
                        <ProgressBar value={r.sold / r.ticketsTotal} className="mt-1" tone={r.ticketsLeft === 0 ? "green" : "primary"} />
                      </div>
                    </TD>
                    <TD className="text-right">{money(r.price)}</TD>
                    <TD className="text-right font-semibold">{money(r.gross)}</TD>
                    <TD className="text-right font-semibold text-gold">{money(r.fee)}</TD>
                    <TD>
                      <StatusBadge label={STATUS[s].label} tone={STATUS[s].tone} sub={s === "on_sale" ? `in ${daysUntil(r.date)} day${daysUntil(r.date) === 1 ? "" : "s"}` : undefined} />
                    </TD>
                    <TActions>
                      {s === "on_sale" || s === "sold_out" ? (
                        <Menu
                          items={[
                            { label: "Message business", onSelect: () => setMessaging(r) },
                            { label: "Cancel event", danger: true, onSelect: () => setCancelling(r) },
                          ]}
                        />
                      ) : null}
                    </TActions>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        )}
      </Card>

      <ConfirmModal
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        onConfirm={confirmCancel}
        title="Cancel this event?"
        body={
          <>
            “{cancelling?.title}” comes off sale and ticket holders are told. {cancelling?.sold ? `${cancelling.business} handles the ${cancelling.sold} refunds.` : ""}
          </>
        }
        confirmLabel="Cancel event"
        danger
      />

      <MessageModal
        open={!!messaging}
        onClose={() => setMessaging(null)}
        to={messaging?.business ?? ""}
        onSend={(message) => {
          if (messaging) sendMessage("business", messaging.business, message);
          act("content", "Messaged business about event", `${messaging?.title} · ${messaging?.business} · “${message}”`, "info");
        }}
      />
    </Page>
  );
}
