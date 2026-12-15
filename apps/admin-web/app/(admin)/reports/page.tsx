"use client";

import { ArrowDown, ArrowUp, Download } from "lucide-react";
import { mockAnalyticsKpis, mockInvoices, mockWalletSpend } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

// Feature 24: cross-app reports, with invoices emailed to businesses automatically.
// KPIs and the spend breakdown are Tang Sushie's real analytics data (the only business
// with that depth of mock data); invoices are the same automatic ones the business app's
// own wallet screen shows (packages/shared mocks/account.ts) — one source, two surfaces.
export default function ReportsPage() {
  const toast = useToast();
  const maxSpend = Math.max(...mockWalletSpend.map((s) => s.amount));

  return (
    <div className="flex flex-col admin-section-gap">
      <div>
        <h1 className="admin-title font-bold text-primary">Reports</h1>
        <p className="mt-1 text-sm text-secondary">Cross-app analytics, with invoices emailed to businesses automatically (Feature 24).</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Tang Sushie — performance</CardTitle>
          <Button size="sm" variant="outline" onClick={() => toast.showToast("Report exported")}>
            <Download size={14} /> Export
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
            {mockAnalyticsKpis.map((k) => {
              const positive = k.changePct >= 0;
              return (
                <div key={k.id} className="rounded-lg border border-subtle p-3">
                  <p className="text-xs text-secondary">{k.label}</p>
                  <p className="admin-stat-value mt-1 font-bold text-primary">{k.value}</p>
                  <p className={`mt-1 flex items-center gap-1 text-xs font-medium ${positive ? "text-success" : "text-danger"}`}>
                    {positive ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
                    {Math.abs(k.changePct)}%
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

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
          <div className="divide-y divide-subtle">
            {mockInvoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-4 admin-card-pad">
                <div>
                  <p className="font-mono text-sm font-semibold text-primary">{inv.number}</p>
                  <p className="mt-0.5 text-xs text-secondary">
                    {inv.description} · {inv.date}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-primary">{money(inv.amount)}</span>
                  <Button size="sm" variant="outline" onClick={() => toast.showToast(`${inv.number} downloaded`)}>
                    <Download size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent>
          <CardDescription>Every top-up, wallet spend and charge is recorded and invoiced automatically; a custom report builder and accounting/CRM sync are explicitly out of scope.</CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}
