"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { mockAnalyticsKpis, mockInvoices, mockPlatformRevenue, type RevenueMonth } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { money } from "@/lib/format";
import { Page } from "@/components/admin/Page";
import { Card, CardHeader, Metric, Rows, Section } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Button } from "@/components/ui/Button";
import { SwitchRow } from "@/components/ui/Switch";
import { Select } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { BarRow } from "@/components/ui/ProgressBar";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { cn } from "@/lib/cn";

const STREAMS: { key: keyof Omit<RevenueMonth, "month">; label: string }[] = [
  { key: "campaigns", label: "Campaign fees" },
  { key: "tickets", label: "Ticket fees" },
  { key: "vouchers", label: "Voucher fees" },
  { key: "sponsored", label: "Sponsored" },
  { key: "messaging", label: "SMS & MMS" },
  { key: "addons", label: "Add-ons" },
];

const total = (m: RevenueMonth) => STREAMS.reduce((s, st) => s + m[st.key], 0);

// A second business's results, shown beside Tang Sushie's so the section reads as "one
// business at a time", not the platform total — no per-business KPI mock exists yet, so
// these are a plausible second set in the same shape as `mockAnalyticsKpis`.
const SECOND_BUSINESS = "Lotus Day Spa";
const secondBusinessKpis = [
  { id: "s_1", label: "Influencer visits", value: "22" },
  { id: "s_2", label: "Code redemptions", value: "64" },
  { id: "s_3", label: "Offer sales", value: "$1,860" },
  { id: "s_4", label: "Deal revenue", value: "$3,145" },
  { id: "s_5", label: "Voucher revenue", value: "$980" },
  { id: "s_6", label: "Members via links", value: "19" },
];

// Feature 24: reports across all apps. Sparkr's own revenue by stream and month, the
// business-side KPIs the client already sees in the business app, the invoices the
// platform emails automatically, and the two automatic business emails.
export default function ReportsPage() {
  const { act } = useAdmin();
  const [monthIdx, setMonthIdx] = useState(mockPlatformRevenue.length - 1);
  const [autoInvoices, setAutoInvoices] = useState(true);
  const [monthlyAnalytics, setMonthlyAnalytics] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportFromIdx, setExportFromIdx] = useState(0);
  const [exportToIdx, setExportToIdx] = useState(mockPlatformRevenue.length - 1);

  const month = mockPlatformRevenue[monthIdx];
  const prev = mockPlatformRevenue[monthIdx - 1];
  const maxMonth = Math.max(...mockPlatformRevenue.map(total));
  const maxStream = Math.max(...STREAMS.map((s) => month[s.key]));
  const sixMonths = mockPlatformRevenue.reduce((s, m) => s + total(m), 0);
  const trend = prev ? Math.round(((total(month) - total(prev)) / total(prev)) * 100) : 0;

  const exportRange = mockPlatformRevenue.slice(exportFromIdx, exportToIdx + 1);
  const exportTotal = exportRange.reduce((s, m) => s + total(m), 0);

  const runExport = () => {
    const from = mockPlatformRevenue[exportFromIdx].month;
    const to = mockPlatformRevenue[exportToIdx].month;
    const range = from === to ? `${from} 2026` : `${from}–${to} 2026`;
    act("payments", "Exported report", `${range} · ${money(exportTotal)} · PDF`, "info");
    setExportOpen(false);
  };

  return (
    <Page
      title="Reports"
      action={
        <Button variant="outline" onClick={() => setExportOpen(true)}>
          <Download size={16} /> Export
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label={`Revenue · ${month.month}`} value={money(total(month))} trendPct={prev ? trend : undefined} tone="brand" />
        <StatTile label="Last 6 months" value={money(sixMonths)} />
        <StatTile label="Biggest stream" value={STREAMS.reduce((a, b) => (month[a.key] >= month[b.key] ? a : b)).label} />
        <StatTile label="Invoices sent" value={mockInvoices.length} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader
            title="Revenue by month"
            aside={
              <Select label="Month" value={String(monthIdx)} onChange={(e) => setMonthIdx(Number(e.target.value))} className="w-28">
                {mockPlatformRevenue.map((m, i) => (
                  <option key={m.month} value={i}>
                    {m.month}
                  </option>
                ))}
              </Select>
            }
          />
          {/* One plain bar per month; picking a month, or the select above, fills in the breakdown beside it. */}
          <div className="flex h-56 gap-3 sm:gap-5">
            {mockPlatformRevenue.map((m, i) => {
              const t = total(m);
              const selected = i === monthIdx;
              return (
                <button key={m.month} type="button" onClick={() => setMonthIdx(i)} className="group flex h-full flex-1 flex-col items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-deep-blue/40" aria-pressed={selected}>
                  <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-end pt-6">
                    <div className="relative w-full max-w-14" style={{ height: `${(t / maxMonth) * 100}%` }}>
                      <span className={cn("absolute inset-x-0 -top-6 text-center text-sm font-bold", selected ? "text-ink" : "text-slate")}>{money(t)}</span>
                      <div className={cn("h-full rounded-t-lg transition-colors", selected ? "bg-deep-blue" : "bg-deep-blue/25 group-hover:bg-deep-blue/40")} />
                    </div>
                  </div>
                  <span className={cn("text-sm font-semibold", selected ? "text-deep-blue" : "text-slate")}>{m.month}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={`${month.month} by stream`} aside={<span className="text-sm font-semibold text-deep-blue">{money(total(month))} total</span>} />
          <div className="mt-2 -mb-2">
            {STREAMS.map((s) => (
              <BarRow key={s.key} label={s.label} value={month[s.key]} max={maxStream} display={money(month[s.key])} labelClassName="text-ink" />
            ))}
          </div>
        </Card>
      </div>

      <Section label="Business-side results">
        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader title={<span className="text-deep-blue">Tang Sushie</span>} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-6">
              {mockAnalyticsKpis.map((k) => (
                <div key={k.id}>
                  <Metric label={k.label} value={k.value} labelClassName="text-ink" />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title={<span className="text-deep-blue">{SECOND_BUSINESS}</span>} />
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-6">
              {secondBusinessKpis.map((k) => (
                <div key={k.id}>
                  <Metric label={k.label} value={k.value} labelClassName="text-ink" />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </Section>

      <Section label="Automatic business emails">
        <Card flush className="px-5 sm:px-6">
          <Rows>
            <SwitchRow
              title="Invoice every wallet movement"
              checked={autoInvoices}
              onChange={(v) => {
                setAutoInvoices(v);
                act("payments", v ? "Turned on automatic invoices" : "Turned off automatic invoices", "All businesses", v ? "success" : "error");
              }}
            />
            <SwitchRow
              title="Monthly analytics email"
              checked={monthlyAnalytics}
              onChange={(v) => {
                setMonthlyAnalytics(v);
                act("payments", v ? "Turned on monthly analytics email" : "Turned off monthly analytics email", "Paying businesses", v ? "success" : "error");
              }}
            />
          </Rows>
        </Card>
      </Section>

      <Section label="Invoices">
        <Card flush>
          <Table>
            <THead>
              <TR>
                <TH sticky>Invoice</TH>
                <TH>For</TH>
                <TH>Date</TH>
                <TH className="text-right">Amount</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {mockInvoices.map((inv) => (
                <TR key={inv.id}>
                  <TD sticky className="font-mono text-[13px] font-bold text-deep-blue">
                    {inv.number}
                  </TD>
                  <TD>
                    Tang Sushie · {inv.description}
                  </TD>
                  <TD className="whitespace-nowrap">{inv.date}</TD>
                  <TD className="text-right font-semibold">{money(inv.amount)}</TD>
                  <TActions>
                    <Button size="sm" variant="secondary" onClick={() => act("payments", "Downloaded invoice", inv.number, "info")} aria-label={`Download ${inv.number}`}>
                      PDF
                    </Button>
                  </TActions>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      </Section>

      <Modal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        title="Export report"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setExportOpen(false)}>
              Cancel
            </Button>
            <Button onClick={runExport} disabled={exportFromIdx > exportToIdx}>
              Export {money(exportTotal)}
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <Select label="From" value={String(exportFromIdx)} onChange={(e) => setExportFromIdx(Number(e.target.value))}>
            {mockPlatformRevenue.map((m, i) => (
              <option key={m.month} value={i}>
                {m.month}
              </option>
            ))}
          </Select>
          <Select label="To" value={String(exportToIdx)} onChange={(e) => setExportToIdx(Number(e.target.value))}>
            {mockPlatformRevenue.map((m, i) => (
              <option key={m.month} value={i}>
                {m.month}
              </option>
            ))}
          </Select>
        </div>
      </Modal>
    </Page>
  );
}
