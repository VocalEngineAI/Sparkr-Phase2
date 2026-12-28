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
import { cn } from "@/lib/cn";

// Feature 26 + docs/08: Sparkr's cut of each kind of sale, and the price of every paid
// feature. Barter campaigns are the one fee that's always free — every other rate here is
// admin-set and still being finalised with the client, so every one of them is editable.
const FIXED_FEES = [{ label: "Barter campaigns", rate: "Free" }];

/** Defaults match packages/shared/fees.ts' `sparkrFeePct` — editing here is an admin-side
 *  display of the policy, same as every other price on this page. */
type CampaignTier = { id: string; label: string; pct: number };
const DEFAULT_CAMPAIGN_TIERS: CampaignTier[] = [
  { id: "under100", label: "Paid campaigns under $100", pct: 10 },
  { id: "100to300", label: "Paid campaigns $100 – $300", pct: 12 },
  { id: "over300", label: "Paid campaigns over $300", pct: 15 },
];

function PriceRow({ price, onSave, compact }: { price: PlatformPrice; onSave: (amount: number) => void; compact?: boolean }) {
  const [value, setValue] = useState(String(price.amount));
  const dirty = Number(value) !== price.amount;
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", compact ? "py-2.5" : "py-3.5")}>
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

function FeeTierRow({ tier, onSave, compact }: { tier: { label: string; pct: number }; onSave: (pct: number) => void; compact?: boolean }) {
  const [value, setValue] = useState(String(tier.pct));
  const dirty = Number(value) !== tier.pct;
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-2", compact ? "py-2.5" : "py-3.5")}>
      <p className="min-w-0 text-sm font-semibold text-ink">{tier.label}</p>
      <div className="flex shrink-0 items-center gap-2">
        <PillInput type="number" min={0} max={100} value={value} onChange={(e) => setValue(e.target.value)} suffix="%" aria-label={`${tier.label} fee`} />
        {dirty ? (
          <Button size="sm" onClick={() => onSave(Math.max(0, Math.min(100, Number(value))))}>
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
  const [ticketFee, setTicketFee] = useState(10);
  const [prices, setPrices] = useState(mockPricing);
  const [campaignTiers, setCampaignTiers] = useState(DEFAULT_CAMPAIGN_TIERS);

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
  const saveTicketFee = (pct: number) => {
    setTicketFee(pct);
    act("fees", "Changed fee", `Event tickets · ${pct}%`);
  };
  const saveCampaignTier = (tier: CampaignTier, pct: number) => {
    setCampaignTiers((list) => list.map((t) => (t.id === tier.id ? { ...t, pct } : t)));
    act("fees", "Changed fee", `${tier.label} · ${pct}%`);
  };

  const messaging = prices.filter((p) => p.id.startsWith("pr_sms") || p.id === "pr_mms");
  const sponsoredPosts = prices.filter((p) => p.id.startsWith("pr_post"));
  const sponsoredDeals = prices.filter((p) => p.id.startsWith("pr_deal"));
  const featured = prices.filter((p) => p.id.startsWith("pr_featured"));
  const addons = prices.filter((p) => ["pr_onetab", "pr_ai", "pr_special", "pr_analytics"].includes(p.id));

  return (
    <Page title="Fees & Pricing">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Vouchers & gift cards" value={`${voucherFee}%`} tone="brand" />
        <StatTile label="Event tickets" value={`${ticketFee}%`} />
        <StatTile label="Paid campaigns" value={`${Math.min(...campaignTiers.map((t) => t.pct))} – ${Math.max(...campaignTiers.map((t) => t.pct))}%`} />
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
            <FeeTierRow tier={{ label: "Event tickets", pct: ticketFee }} onSave={saveTicketFee} />
            {campaignTiers.map((t) => (
              <FeeTierRow key={t.id} tier={t} onSave={(pct) => saveCampaignTier(t, pct)} />
            ))}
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Section label="Sponsored posts">
          <Card flush className="px-4 sm:px-5">
            <Rows>
              {sponsoredPosts.map((p) => (
                <PriceRow key={p.id} price={p} onSave={(n) => savePrice(p, n)} compact />
              ))}
            </Rows>
          </Card>
        </Section>
        <Section label="Sponsored deals">
          <Card flush className="px-4 sm:px-5">
            <Rows>
              {sponsoredDeals.map((p) => (
                <PriceRow key={p.id} price={p} onSave={(n) => savePrice(p, n)} compact />
              ))}
            </Rows>
          </Card>
        </Section>
        <Section label="Featured campaigns">
          <Card flush className="px-4 sm:px-5">
            <Rows>
              {featured.map((p) => (
                <PriceRow key={p.id} price={p} onSave={(n) => savePrice(p, n)} compact />
              ))}
            </Rows>
          </Card>
        </Section>
        <Section label="SMS & picture messages">
          <Card flush className="px-4 sm:px-5">
            <Rows>
              {messaging.map((p) => (
                <PriceRow key={p.id} price={p} onSave={(n) => savePrice(p, n)} compact />
              ))}
            </Rows>
          </Card>
        </Section>
        <Section label="Add-ons">
          <Card flush className="px-4 sm:px-5">
            <Rows>
              {addons.map((p) => (
                <PriceRow key={p.id} price={p} onSave={(n) => savePrice(p, n)} compact />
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
