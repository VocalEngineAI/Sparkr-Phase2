"use client";

import { useState } from "react";
import { mockPricing, mockTopUpPackages, type PlatformPrice } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { money } from "@/lib/format";
import { Page } from "@/components/admin/Page";
import { Card, Rows, Section } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PillInput } from "@/components/ui/Field";

// Feature 26 + docs/08: Sparkr's cut of each kind of sale, and the price of every paid
// feature. The voucher / gift-card rate is the one fee the proposal calls adjustable; the
// ticket fee and campaign tiers are fixed by the proposal (packages/shared/fees.ts). Prices
// are admin-set and still being finalised with the client, so every one of them is editable.
const FIXED_FEES = [
  { label: "Event tickets", rate: "10%" },
  { label: "Paid campaigns under $100", rate: "10%" },
  { label: "Paid campaigns $100 – $300", rate: "15%" },
  { label: "Paid campaigns over $300", rate: "20%" },
  { label: "Barter campaigns", rate: "Free" },
];

function PriceRow({ price, onSave }: { price: PlatformPrice; onSave: (amount: number) => void }) {
  const [value, setValue] = useState(String(price.amount));
  const dirty = Number(value) !== price.amount;
  return (
    <div className="flex items-center justify-between gap-4 py-3.5">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
          {price.label}
          {price.tbd ? <Badge label="Price TBD" tone="warning" /> : null}
        </p>
        <p className="mt-0.5 text-xs text-slate">{price.unit}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <PillInput type="number" min={0} step={price.amount < 1 ? 0.01 : 1} value={value} onChange={(e) => setValue(e.target.value)} prefix="$" aria-label={`${price.label} price`} />
        {dirty ? (
          <Button size="sm" onClick={() => onSave(Number(value))}>
            Save
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export default function FeesPage() {
  const { act } = useAdmin();
  const [voucherFee, setVoucherFee] = useState(5);
  const [voucherDraft, setVoucherDraft] = useState("5");
  const [prices, setPrices] = useState(mockPricing);

  const savePrice = (p: PlatformPrice, amount: number) => {
    setPrices((list) => list.map((x) => (x.id === p.id ? { ...x, amount, tbd: false } : x)));
    act("fees", "Changed price", `${p.label} · ${money(amount)} ${p.unit}`);
  };
  const saveVoucherFee = () => {
    const n = Math.max(0, Math.min(100, Number(voucherDraft)));
    setVoucherFee(n);
    setVoucherDraft(String(n));
    act("fees", "Changed fee", `Vouchers & gift cards · ${n}%`);
  };

  const messaging = prices.filter((p) => p.id.startsWith("pr_sms") || p.id === "pr_mms");
  const placements = prices.filter((p) => p.id.startsWith("pr_post") || p.id === "pr_deal" || p.id === "pr_featured");
  const addons = prices.filter((p) => ["pr_onetab", "pr_ai", "pr_special", "pr_analytics"].includes(p.id));

  return (
    <Page title="Fees & Pricing">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Vouchers & gift cards" value={`${voucherFee}%`} tone="brand" />
        <StatTile label="Event tickets" value="10%" />
        <StatTile label="Paid campaigns" value="10 – 20%" />
        <StatTile label="Prices to finalise" value={prices.filter((p) => p.tbd).length} tone={prices.some((p) => p.tbd) ? "gold" : "white"} />
      </div>

      <Section label="Sparkr's fees">
        <Card flush className="px-5 sm:px-6">
          <Rows>
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-semibold text-ink">Vouchers & gift cards</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <PillInput type="number" min={0} max={100} value={voucherDraft} onChange={(e) => setVoucherDraft(e.target.value)} suffix="%" aria-label="Voucher and gift card fee" />
                {Number(voucherDraft) !== voucherFee ? (
                  <Button size="sm" onClick={saveVoucherFee}>
                    Save
                  </Button>
                ) : null}
              </div>
            </div>
            {FIXED_FEES.map((f) => (
              <div key={f.label} className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-ink">{f.label}</p>
                </div>
                <span className="shrink-0 text-base font-bold text-ink">{f.rate}</span>
              </div>
            ))}
          </Rows>
        </Card>
      </Section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Section label="SMS & picture messages">
          <Card flush className="px-5 sm:px-6">
            <Rows>
              {messaging.map((p) => (
                <PriceRow key={p.id} price={p} onSave={(n) => savePrice(p, n)} />
              ))}
            </Rows>
          </Card>
        </Section>
        <Section label="Featured & sponsored spots">
          <Card flush className="px-5 sm:px-6">
            <Rows>
              {placements.map((p) => (
                <PriceRow key={p.id} price={p} onSave={(n) => savePrice(p, n)} />
              ))}
            </Rows>
          </Card>
        </Section>
        <Section label="Add-ons">
          <Card flush className="px-5 sm:px-6">
            <Rows>
              {addons.map((p) => (
                <PriceRow key={p.id} price={p} onSave={(n) => savePrice(p, n)} />
              ))}
            </Rows>
          </Card>
        </Section>
      </div>

      <Section label="Customer wallet top-up packages">
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {mockTopUpPackages.map((t) => (
            <Card key={t.id} tone="tint" className="items-start">
              <p className="text-2xl font-bold tracking-tight text-ink">{money(t.pay)}</p>
              <p className="mt-1 text-sm text-slate">
                + <span className="font-semibold text-green">{money(t.bonus)}</span> bonus credit
              </p>
            </Card>
          ))}
        </div>
      </Section>
    </Page>
  );
}
