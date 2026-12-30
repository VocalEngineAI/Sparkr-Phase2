"use client";

import { useState } from "react";
import { mockBusiness, mockCreator, mockCreatorPayouts, mockCreatorWallet, mockInfluencerDirectory, mockPlaces, mockWalletTransactions, type WalletDue } from "@sparkr/shared";
import { useAdmin } from "@/lib/admin-context";
import { fmtDate, money } from "@/lib/format";
import { EmptyState, Page } from "@/components/admin/Page";
import { Card, Rows, Section } from "@/components/ui/Card";
import { StatTile } from "@/components/ui/StatTile";
import { Badge, StatusBadge, type Tone } from "@/components/ui/Badge";
import { Avatar } from "@/components/ui/Avatar";
import { Tabs } from "@/components/ui/Tabs";
import { Button } from "@/components/ui/Button";
import { Menu } from "@/components/ui/Menu";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Field";
import { Table, TActions, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { cn } from "@/lib/cn";

type Tab = "stripe" | "payouts" | "wallets";

// Same fixed demo values as the Businesses page, in mockPlaces order (the last 15 are the
// businesses the influencer side's campaigns/promo events/payouts name).
const WALLET = [
  mockBusiness.walletBalance, 320, 0, 760, 95, 1240, 410, 0, 530,
  180, 920, 60, 0, 310, 740, 1480, 0, 95, 0, 210, 0, 40, 0, 150,
];
const STRIPE = [
  mockBusiness.payoutsConnected, true, false, true, true, true, false, true, false,
  true, true, false, true, false, true, true, false, false, true, false, false, false, false, false,
];
const LAST_TOPUP = [
  "Nov 28 · $500", "Dec 2 · $250", "—", "Dec 10 · $1,000", "Nov 15 · $100", "Dec 14 · $500", "Nov 30 · $250", "—", "Dec 18 · $500",
  "Dec 1 · $200", "Nov 20 · $750", "—", "—", "Dec 5 · $150", "Nov 22 · $600", "Dec 12 · $1,200", "—", "—", "—", "Dec 8 · $200", "—", "—", "—", "Dec 16 · $150",
];
const INFLUENCER_STRIPE = [true, true, false, true, false];

const PAYOUT: Record<string, { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "success" },
  processing: { label: "Processing", tone: "info" },
  pending: { label: "Pending", tone: "warning" },
};

// Feature 25's unpaid-campaign enforcement (the 72-hour rule: remind, disable, ban) above
// Feature 26's money plumbing: who has Stripe Connect, what influencers have been paid,
// and what businesses hold in their prepaid wallets. Sparkr never holds customer funds.
export default function PaymentsPage() {
  const { dues, removeDue, act, sendMessage } = useAdmin();
  const [tab, setTab] = useState<Tab>("stripe");
  const [confirm, setConfirm] = useState<{ due: WalletDue; action: "disable" | "ban" } | null>(null);
  const [credit, setCredit] = useState<{ id: string; name: string } | null>(null);
  const [creditAmount, setCreditAmount] = useState("");
  const [credits, setCredits] = useState<Record<string, number>>({});

  const remind = (d: WalletDue) => {
    sendMessage("business", mockBusiness.name, `Reminder: your ${d.campaign} campaign payout to ${d.handle} (${money(d.amount)}) is due.`);
    act("payments", "Sent payment reminder", `${d.campaign} · ${d.handle}`, "info");
  };
  const confirmAction = () => {
    if (!confirm) return;
    removeDue(confirm.due.id);
    act("payments", confirm.action === "disable" ? "Disabled unpaid campaign" : "Banned business for non-payment", `${confirm.due.campaign} · ${confirm.due.handle}`, "error");
  };
  const addCredit = () => {
    const n = Number(creditAmount);
    if (!credit || !n) return;
    setCredits((m) => ({ ...m, [credit.id]: (m[credit.id] ?? 0) + n }));
    act("payments", `Added ${money(n)} wallet credit`, credit.name);
    setCredit(null);
    setCreditAmount("");
  };

  const businesses = mockPlaces.map((p, i) => ({ id: p.id, name: p.name, logo: p.logo, tagline: p.tagline, stripe: STRIPE[i] ?? false, wallet: (WALLET[i] ?? 0) + (credits[p.id] ?? 0), lastTopUp: LAST_TOPUP[i] ?? "—" }));
  const influencers = [
    { id: "creator", name: mockCreator.name, handle: mockCreator.handle, stripe: true, method: mockCreatorWallet.payoutMethod },
    ...mockInfluencerDirectory.map((i, idx) => ({ id: i.id, name: i.name, handle: i.handle, stripe: INFLUENCER_STRIPE[idx] ?? false, method: INFLUENCER_STRIPE[idx] ? "Stripe · connected" : "" })),
  ];
  const connected = businesses.filter((b) => b.stripe).length + influencers.filter((i) => i.stripe).length;
  const walletTotal = businesses.reduce((s, b) => s + b.wallet, 0);
  const paidOut = mockCreatorPayouts.filter((p) => p.status === "paid" && p.kind !== "withdrawal").reduce((s, p) => s + p.net, 0);
  const feesTaken = mockCreatorPayouts.filter((p) => p.kind === "campaign").reduce((s, p) => s + p.fee, 0);
  const owed = dues.reduce((s, d) => s + d.amount, 0);

  return (
    <Page title="Payments">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Unpaid campaigns" value={dues.length} tone={dues.length ? "coral" : "white"} />
        <StatTile label="Stripe connected" value={`${connected} / ${businesses.length + influencers.length}`} />
        <StatTile label="Paid to influencers" value={money(paidOut)} />
        <StatTile label="In business wallets" value={money(walletTotal)} />
      </div>

      <Section label="Unpaid campaign alerts">
        {dues.length === 0 ? (
          <Card>
            <EmptyState>Nothing overdue right now.</EmptyState>
          </Card>
        ) : (
          <div className="flex flex-col gap-3">
            {dues.map((d) => {
              const overdue = d.hoursLeft <= 0;
              return (
                <Card key={d.id} tone={overdue ? "coral" : "gold"}>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-4">
                      <div className={cn("flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-tile bg-white/70 leading-none", overdue ? "text-coral" : "text-gold")}>
                        <span className="text-xl font-bold">{overdue ? "!" : d.hoursLeft}</span>
                        <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wide">{overdue ? "late" : "hrs"}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-base font-bold text-ink">
                          {d.campaign} <span className="font-medium text-ink/60">· {d.handle}</span>
                        </p>
                        <p className="mt-0.5 text-sm text-ink/70">
                          {mockBusiness.name} owes {money(d.amount)} · approved {fmtDate(d.approvedOn)} · {overdue ? "past the 72-hour window" : `${d.hoursLeft} hours left`}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Button variant="outline" size="compact" onClick={() => remind(d)}>
                        Remind
                      </Button>
                      <Menu
                        items={[
                          { label: "Disable campaign", danger: true, onSelect: () => setConfirm({ due: d, action: "disable" }) },
                          { label: "Ban business", danger: true, onSelect: () => setConfirm({ due: d, action: "ban" }) },
                        ]}
                      />
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </Section>

      <Tabs<Tab>
        items={[
          { key: "stripe", label: "Stripe accounts" },
          { key: "payouts", label: "Influencer payouts", count: mockCreatorPayouts.length },
          { key: "wallets", label: "Business wallets", count: businesses.length },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "stripe" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card flush>
            <p className="px-5 pt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate sm:px-6">Businesses</p>
            <Rows className="px-5 sm:px-6">
              {businesses.map((b) => (
                <div key={b.id} className="flex items-center gap-3 py-3">
                  <Avatar name={b.name} src={b.logo} square size="sm" />
                  <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{b.name}</p>
                  <StatusBadge label={b.stripe ? "Connected" : "Not connected"} tone={b.stripe ? "success" : "neutral"} />
                  {!b.stripe ? (
                    <Button size="sm" variant="secondary" onClick={() => act("payments", "Sent Stripe connect link", b.name, "info")}>
                      Send link
                    </Button>
                  ) : null}
                </div>
              ))}
            </Rows>
          </Card>
          <Card flush>
            <p className="px-5 pt-5 text-[11px] font-bold uppercase tracking-[0.14em] text-slate sm:px-6">Influencers</p>
            <Rows className="px-5 sm:px-6">
              {influencers.map((i) => (
                <div key={i.id} className="flex items-center gap-3 py-3">
                  <Avatar name={i.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{i.name}</p>
                    <p className="truncate text-xs text-slate">{i.method || i.handle}</p>
                  </div>
                  <StatusBadge label={i.stripe ? "Connected" : "Not connected"} tone={i.stripe ? "success" : "neutral"} />
                  {!i.stripe ? (
                    <Button size="sm" variant="secondary" onClick={() => act("payments", "Sent Stripe connect link", `${i.name} · ${i.handle}`, "info")}>
                      Send link
                    </Button>
                  ) : null}
                </div>
              ))}
            </Rows>
          </Card>
        </div>
      ) : null}

      {tab === "payouts" ? (
        <Card flush>
          <Table>
            <THead>
              <TR>
                <TH sticky>Payout</TH>
                <TH>Kind</TH>
                <TH className="text-right">Gross</TH>
                <TH className="text-right">Sparkr fee</TH>
                <TH className="text-right">Net</TH>
                <TH>Status</TH>
                <TH>Date</TH>
              </TR>
            </THead>
            <TBody>
              {mockCreatorPayouts.map((p) => (
                <TR key={p.id}>
                  <TD sticky>
                    <p className="font-semibold">{p.title}</p>
                    <p className="text-xs text-slate">
                      {mockCreator.handle} · {p.business}
                    </p>
                  </TD>
                  <TD>
                    <Badge label={p.kind === "campaign" ? "Campaign" : p.kind === "event" ? "Event commission" : "Withdrawal"} tone={p.kind === "withdrawal" ? "neutral" : "info"} />
                  </TD>
                  <TD className="text-right">{money(p.gross)}</TD>
                  <TD className="text-right text-gold">{p.fee ? money(p.fee) : "—"}</TD>
                  <TD className="text-right font-semibold">{money(p.net)}</TD>
                  <TD>
                    <StatusBadge label={PAYOUT[p.status].label} tone={PAYOUT[p.status].tone} />
                  </TD>
                  <TD className="whitespace-nowrap">
                    {p.date}
                    {p.time ? ` · ${p.time}` : ""}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      ) : null}

      {tab === "wallets" ? (
        <Card flush>
          <Table>
            <THead>
              <TR>
                <TH sticky>Business</TH>
                <TH className="text-right">Balance</TH>
                <TH>Last top-up</TH>
                <TH>Stripe</TH>
                <TH />
              </TR>
            </THead>
            <TBody>
              {businesses.map((b) => (
                <TR key={b.id}>
                  <TD sticky>
                    <div className="flex items-center gap-3">
                      <Avatar name={b.name} src={b.logo} square size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{b.name}</p>
                        {b.id === mockPlaces[0].id ? <p className="text-xs text-slate">{mockWalletTransactions.length} movements · all invoiced</p> : null}
                      </div>
                    </div>
                  </TD>
                  <TD className={cn("text-right font-semibold", b.wallet === 0 && "text-coral")}>{money(b.wallet)}</TD>
                  <TD className="whitespace-nowrap">{b.lastTopUp}</TD>
                  <TD>
                    <StatusBadge label={b.stripe ? "Connected" : "Not connected"} tone={b.stripe ? "success" : "neutral"} />
                  </TD>
                  <TActions>
                    <Button size="sm" variant="secondary" onClick={() => setCredit({ id: b.id, name: b.name })}>
                      Add credit
                    </Button>
                  </TActions>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>
      ) : null}

      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={confirmAction}
        title={confirm?.action === "ban" ? "Ban this business?" : "Disable this campaign?"}
        body={
          confirm?.action === "ban"
            ? `${mockBusiness.name} loses access to every Sparkr feature until the ${money(confirm.due.amount)} is paid and an admin lifts the ban.`
            : `“${confirm?.due.campaign}” is taken down and no new influencers can be hired until the ${money(confirm?.due.amount ?? 0)} is paid.`
        }
        confirmLabel={confirm?.action === "ban" ? "Ban business" : "Disable campaign"}
        danger
      />

      <Modal
        open={!!credit}
        onClose={() => setCredit(null)}
        title="Add wallet credit"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setCredit(null)}>
              Cancel
            </Button>
            <Button onClick={addCredit} disabled={!Number(creditAmount)}>
              Add {Number(creditAmount) ? money(Number(creditAmount)) : "credit"}
            </Button>
          </>
        }
      >
        <p className="mb-4 text-sm text-slate">{credit?.name}</p>
        <Input label="Amount" prefix="$" type="number" min={1} value={creditAmount} onChange={(e) => setCreditAmount(e.target.value)} placeholder="50" autoFocus className="sm:w-48" />
      </Modal>
    </Page>
  );
}
