"use client";

import { Banknote, Download, Gift, Megaphone, Tag, Ticket, UserPlus, type LucideIcon } from "lucide-react";
import { mockAnalyticsKpis, mockInvoices, mockWalletSpend } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatCard } from "@/components/ui/StatCard";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { useToast } from "@/components/ui/Toast";
import { Page } from "@/components/admin/Page";

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

// Feature 24: cross-app reports, with invoices emailed to businesses automatically.
// KPIs and the spend breakdown are Tang Sushie's real analytics data (the only business
// with that depth of mock data); invoices are the same automatic ones the business app's
// own wallet screen shows (packages/shared mocks/account.ts) — one source, two surfaces.
// One icon per KPI tile, keyed by the mock's id; anything unknown falls back to Banknote.
const KPI_ICON: Record<string, LucideIcon> = { k_1: Megaphone, k_2: Ticket, k_3: Tag, k_4: Banknote, k_5: Gift, k_6: UserPlus };

export default function ReportsPage() {
  const toast = useToast();
  const maxSpend = Math.max(...mockWalletSpend.map((s) => s.amount));

  return (
    <Page
      title="Reports"
      description="Cross-app analytics, with invoices emailed to businesses automatically (Feature 24)."
      action={
        <Button variant="outline" size="compact" onClick={() => toast.showToast("Report exported")}>
          <Download size={16} /> Export report
        </Button>
      }
    >

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold text-primary">Tang Sushie — performance</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {mockAnalyticsKpis.map((k) => (
            <StatCard key={k.id} icon={KPI_ICON[k.id] ?? Banknote} label={k.label} value={k.value} trendPct={k.changePct} />
          ))}
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Wallet spend by category</CardTitle>
          <span className="text-sm text-secondary">This month</span>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {mockWalletSpend.map((s) => (
            <div key={s.label} className="flex items-center gap-3">
              <span className="w-28 shrink-0 text-sm text-secondary">{s.label}</span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-subtle">
                <div className="h-full rounded-full bg-brand-blue" style={{ width: `${(s.amount / maxSpend) * 100}%` }} />
              </div>
              <span className="w-16 shrink-0 text-right text-sm font-semibold text-primary">{money(s.amount)}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Invoices</CardTitle>
          <span className="text-sm text-secondary">Auto-emailed to the business</span>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <TR>
                <TH sticky>Invoice</TH>
                <TH>Description</TH>
                <TH>Date</TH>
                <TH className="text-right">Amount</TH>
                <TH className="text-right">Actions</TH>
              </TR>
            </THead>
            <TBody>
              {mockInvoices.map((inv) => (
                <TR key={inv.id}>
                  <TD sticky className="font-mono font-semibold">
                    {inv.number}
                  </TD>
                  <TD className="text-secondary">{inv.description}</TD>
                  <TD className="whitespace-nowrap text-secondary">{inv.date}</TD>
                  <TD className="text-right font-semibold">{money(inv.amount)}</TD>
                  <TActions>
                    <Button size="compact" variant="outline" onClick={() => toast.showToast(`${inv.number} downloaded`)} aria-label={`Download ${inv.number}`}>
                      <Download size={16} /> PDF
                    </Button>
                  </TActions>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <CardDescription>Every top-up, wallet spend and charge is recorded and invoiced automatically; a custom report builder and accounting/CRM sync are explicitly out of scope.</CardDescription>
        </CardContent>
      </Card>
    </Page>
  );
}
