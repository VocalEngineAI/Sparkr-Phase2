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
import { BarRow } from "@/components/ui/ProgressBar";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { cn } from "@/lib/cn";

const STREAMS: { key: keyof Omit<RevenueMonth, "month">; label: string; color: string; tone: "primary" | "gold" | "green" | "coral" }[] = [
  { key: "campaigns", label: "Campaign fees", color: "bg-deep-blue", tone: "primary" },
  { key: "tickets", label: "Ticket fees", color: "bg-deep-blue", tone: "primary" },
  { key: "vouchers", label: "Voucher & gift card fees", color: "bg-gold", tone: "gold" },
  { key: "sponsored", label: "Featured & sponsored", color: "bg-coral", tone: "coral" },
  { key: "messaging", label: "SMS & MMS", color: "bg-green", tone: "green" },
  { key: "addons", label: "Add-ons & AI", color: "bg-ink", tone: "primary" },
];

const total = (m: RevenueMonth) => STREAMS.reduce((s, st) => s + m[st.key], 0);

// Feature 24: reports across all apps. Sparkr's own revenue by stream and month, the
// business-side KPIs the client already sees in the business app, the invoices the
// platform emails automatically, and the two automatic business emails.
export default function ReportsPage() {
  const { act } = useAdmin();
  const [monthIdx, setMonthIdx] = useState(mockPlatformRevenue.length - 1);
  const [autoInvoices, setAutoInvoices] = useState(true);
  const [monthlyAnalytics, setMonthlyAnalytics] = useState(true);

  const month = mockPlatformRevenue[monthIdx];
  const prev = mockPlatformRevenue[monthIdx - 1];
  const maxMonth = Math.max(...mockPlatformRevenue.map(total));
  const maxStream = Math.max(...STREAMS.map((s) => month[s.key]));
  const sixMonths = mockPlatformRevenue.reduce((s, m) => s + total(m), 0);
  const trend = prev ? Math.round(((total(month) - total(prev)) / total(prev)) * 100) : 0;

  return (
    <Page
      title="Reports"
      action={
        <Button variant="outline" onClick={() => act("payments", "Exported report", `${month.month} 2026 · PDF`, "info")}>
          <Download size={16} /> Export {month.month}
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
          <CardHeader title="Revenue by month" />
          <div className="flex h-56 items-end gap-3 sm:gap-5">
            {mockPlatformRevenue.map((m, i) => {
              const t = total(m);
              const selected = i === monthIdx;
              return (
                <button key={m.month} type="button" onClick={() => setMonthIdx(i)} className="group flex h-full flex-1 flex-col items-center justify-end gap-2 rounded-lg focus-visible:outline-none" aria-pressed={selected}>
                  <span className={cn("text-xs font-bold", selected ? "text-ink" : "text-slate")}>{money(t)}</span>
                  <div className="flex w-full flex-col-reverse overflow-hidden rounded-t-[10px] rounded-b-[6px]" style={{ height: `${(t / maxMonth) * 100}%` }}>
                    {STREAMS.map((s) => (
                      <div key={s.key} className={cn(s.color, "w-full transition-opacity", selected ? "opacity-100" : "opacity-45 group-hover:opacity-70")} style={{ height: `${(m[s.key] / t) * 100}%` }} />
                    ))}
                  </div>
                  <span className={cn("text-xs font-bold uppercase tracking-wide", selected ? "text-deep-blue" : "text-slate")}>{m.month}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title={`${month.month} by stream`} sub={`${money(total(month))} total`} />
          <div className="-my-2">
            {STREAMS.map((s) => (
              <BarRow key={s.key} label={s.label} value={month[s.key]} max={maxStream} display={money(month[s.key])} tone={s.tone} />
            ))}
          </div>
        </Card>
      </div>

      <Section label="Business-side results · Tang Sushie">
        <Card>
          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-6">
            {mockAnalyticsKpis.map((k) => (
              <div key={k.id}>
                <Metric label={k.label} value={k.value} />
                {k.changePct !== undefined ? <p className={cn("mt-1 text-xs font-semibold", k.changePct >= 0 ? "text-green" : "text-coral")}>{k.changePct >= 0 ? "+" : ""}{k.changePct}% vs last month</p> : null}
              </div>
            ))}
          </div>
        </Card>
      </Section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Section label="Invoices" className="lg:col-span-3">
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
                    <TD className="text-slate">
                      Tang Sushie · {inv.description}
                    </TD>
                    <TD className="whitespace-nowrap text-slate">{inv.date}</TD>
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

        <Section label="Automatic business emails" className="lg:col-span-2">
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
      </div>
    </Page>
  );
}
