"use client";

import { useState } from "react";
import { Ban, CheckCircle2, Clock } from "lucide-react";
import { mockBusiness, mockWalletDues } from "@sparkr/shared";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge, type BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

const money = (n: number) => `$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Feature 26: Stripe Connect payouts, the platform fee structure, the business wallet, and
// the "unpaid campaign alerts" admin enforcement rule — paid campaigns not paid from the
// wallet within 72 hours of approval are flagged here (mockWalletDues' hoursLeft; a value
// <= 0 means the window has already passed). The 5% voucher/gift-card rate is editable here
// (adjustable per the proposal) via local state only; the other rates are fixed by the
// proposal's own tiers (sparkrFeePct) and ticket fee, not meant to be admin-adjustable.
export default function PaymentsPage() {
  const toast = useToast();
  const [voucherFeePct, setVoucherFeePct] = useState(5);
  const [dues, setDues] = useState(mockWalletDues);

  const act = (id: string, action: "remind" | "disable" | "ban") => {
    const due = dues.find((d) => d.id === id);
    if (!due) return;
    if (action === "remind") toast.showToast(`Reminder sent for ${due.campaign}`);
    else {
      setDues((list) => list.filter((d) => d.id !== id));
      toast.showToast(action === "disable" ? `${due.campaign} payment disabled` : "Business banned", "error");
    }
  };

  return (
    <div className="flex flex-col admin-section-gap">
      <div>
        <h1 className="admin-title font-bold text-primary">Payments & Fees</h1>
        <p className="mt-1 text-sm text-secondary">Stripe Connect payouts, platform fees, and unpaid-campaign enforcement (Feature 26).</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Unpaid campaign alerts</CardTitle>
          <Badge label={`${dues.length} flagged`} tone={dues.length ? "warning" : "success"} />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {dues.length === 0 ? (
            <p className="text-sm text-secondary">Nothing overdue right now.</p>
          ) : (
            dues.map((d) => {
              const overdue = d.hoursLeft <= 0;
              return (
                <div key={d.id} className="flex flex-col gap-3 rounded-lg border border-subtle p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${overdue ? "bg-danger/10 text-danger" : "bg-warning/10 text-warning"}`}>
                      <Clock size={18} />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-primary">
                        {d.campaign} · {d.handle}
                      </p>
                      <p className="mt-0.5 text-xs text-secondary">
                        {money(d.amount)} due · approved {d.approvedOn} · {overdue ? "past the 72-hour window" : `${d.hoursLeft}h left`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button size="sm" variant="outline" onClick={() => act(d.id, "remind")}>
                      Remind
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => act(d.id, "disable")}>
                      Disable
                    </Button>
                    <Button size="sm" variant="destructive" onClick={() => act(d.id, "ban")}>
                      <Ban size={14} /> Ban
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Fee structure</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-subtle">
            <div className="flex items-center justify-between gap-4 admin-card-pad">
              <div>
                <p className="text-sm font-semibold text-primary">Vouchers & gift cards</p>
                <p className="mt-0.5 text-xs text-secondary">Default 5%, adjustable. Sales go straight to the business via Stripe Connect.</p>
              </div>
              <label className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={voucherFeePct}
                  onChange={(e) => setVoucherFeePct(Number(e.target.value))}
                  onBlur={() => toast.showToast(`Voucher & gift card fee set to ${voucherFeePct}%`)}
                  className="h-9 w-16 rounded-lg border border-subtle bg-card px-2 text-right text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
                />
                <span className="text-sm font-semibold text-primary">%</span>
              </label>
            </div>
            {(
              [
                { label: "Event tickets", rate: "10%", tone: "info", note: "Of every ticket sale, deducted before the business is paid." },
                { label: "Paid influencer campaigns — under $100", rate: "10%", tone: "info", note: "Deducted from the wallet payment before the influencer is paid." },
                { label: "Paid influencer campaigns — $100–300", rate: "15%", tone: "info", note: "Deducted from the wallet payment before the influencer is paid." },
                { label: "Paid influencer campaigns — over $300", rate: "20%", tone: "info", note: "Deducted from the wallet payment before the influencer is paid." },
                { label: "Barter influencer campaigns", rate: "Free", tone: "neutral", note: "No Sparkr fee — only credit/dining value changes hands." },
              ] satisfies { label: string; rate: string; tone: BadgeTone; note: string }[]
            ).map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-4 admin-card-pad">
                <div>
                  <p className="text-sm font-semibold text-primary">{row.label}</p>
                  <p className="mt-0.5 text-xs text-secondary">{row.note}</p>
                </div>
                <Badge label={row.rate} tone={row.tone} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{mockBusiness.name}</CardTitle>
          <Badge label={mockBusiness.payoutsConnected ? "Stripe connected" : "Not connected"} tone={mockBusiness.payoutsConnected ? "success" : "danger"} />
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-xs text-secondary">Wallet balance</p>
              <p className="admin-stat-value font-bold text-primary">{money(mockBusiness.walletBalance)}</p>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-success">
              <CheckCircle2 size={16} /> Payouts go straight to the business — Sparkr never holds customer funds.
            </div>
          </div>
          <CardDescription className="mt-4">
            Top-ups are non-refundable and fund campaigns, SMS/MMS bundles, AI features and add-ons. Every top-up, spend and charge is recorded and invoiced automatically — see Reports.
          </CardDescription>
        </CardContent>
      </Card>
    </div>
  );
}
