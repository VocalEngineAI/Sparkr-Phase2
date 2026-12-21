import React, { useState } from "react";
import { View } from "react-native";
import { Icon } from "@sparkr/ui/components/icons";
import { mockCreatorWallet, type CreatorPayout } from "@sparkr/shared";
import { BankCard } from "../../components/business/BankCard";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { DetailRows } from "@sparkr/ui/components/DetailRows";
import Field from "@sparkr/ui/components/Field";
import type { HelpItem } from "@sparkr/ui/components/Help";
import { useToast } from "@sparkr/ui/components/Toast";
import { Badge, Button, Card, EmptyState, LinkButton, ListRow, money, notYet, Screen, Section, Text, toneColors, useHeaderButton, type JumpLink, type Tone } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { useInfluencer } from "../../context/InfluencerContext";
import { downloadReportPdf } from "../../lib/report";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Wallet (Feature 22), laid out like the business Wallet so both roles' money reads the same:
// the bank card at the top of the page, then what's on the way (approved posts are paid from
// the business's Sparkr wallet within 72 hours, minus Sparkr's fee), cash-out to the
// connected Stripe account (the business side's Top up, in reverse), the payout account,
// and a flat day-by-day ledger whose rows open their breakdown. Event commissions land here too.

/** Smallest cash-out Stripe will send. */
const MIN_CASH_OUT = 10;
const PRESETS = [50, 100, 200] as const;

const SECTIONS: JumpLink[] = [
  { key: "pending", label: "On the way" },
  { key: "cashout", label: "Cash out" },
  { key: "account", label: "Payout account" },
  { key: "activity", label: "Transactions" },
];

const STATUS: Record<CreatorPayout["status"], { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "success" },
  processing: { label: "Processing", tone: "accent" },
  pending: { label: "Awaiting approval", tone: "neutral" },
};

// What the ⓘ next to "On the way" explains (docs/05, docs/08).
const PAYOUT_HELP: HelpItem[] = [
  { title: "Paid within 72 hours", text: "When the business approves your post, they pay from their Sparkr wallet within 72 hours and it lands here as available." },
  { title: "Sparkr's fee comes off first", text: "10% on campaigns under $100, 15% from $100 to $300, and 20% above that. Event commissions and barter campaigns have no fee." },
  { title: "Cash out any time", text: "Send any amount from $10 to your bank through Stripe. It's free and arrives in 1–2 business days." },
];

/** Money coming in that hasn't landed yet: campaign and event earnings not paid out. */
const isIncoming = (p: CreatorPayout) => p.kind !== "withdrawal" && p.status !== "paid";

export default function InfluencerWalletScreen({ navigation }: InfluencerMoreScreenProps<"Wallet">) {
  const toast = useToast();
  const { profile, balance, payouts, cashOut } = useInfluencer();

  // Either a preset (or "all") is picked, or the creator types their own amount.
  const [preset, setPreset] = useState<number | "all" | null>("all");
  const [custom, setCustom] = useState("");
  const [review, setReview] = useState(false);
  const [detail, setDetail] = useState<CreatorPayout | null>(null);
  const [printing, setPrinting] = useState(false);

  const typed = Number(custom);
  const amount = preset === "all" ? balance : preset ?? (custom && Number.isFinite(typed) ? typed : 0);
  const amountError =
    preset === null && custom ? (amount < MIN_CASH_OUT ? `The minimum is ${money(MIN_CASH_OUT)}` : amount > balance ? `You have ${money(balance, true)} available` : null) : null;
  const canCashOut = amount >= MIN_CASH_OUT && amount <= balance;

  const incoming = payouts.filter(isIncoming);
  const onTheWay = incoming.reduce((n, p) => n + p.net, 0);
  const ledger = payouts.filter((p) => !isIncoming(p));
  // One list, grouped by day: a small grey date, that day's movements under it.
  const days = ledger.reduce<{ date: string; items: CreatorPayout[] }[]>((acc, p) => {
    const day = acc[acc.length - 1];
    if (day && day.date === p.date) day.items.push(p);
    else acc.push({ date: p.date, items: [p] });
    return acc;
  }, []);

  const statement = async () => {
    if (printing) return;
    setPrinting(true);
    try {
      await downloadReportPdf({
        business: `${profile.name} (${profile.handle})`,
        title: "Earnings statement",
        period: `As of ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`,
        sections: [
          {
            title: "Summary",
            rows: [
              ["Available", money(balance, true)],
              ["On the way", money(onTheWay, true)],
              ["Lifetime earnings", money(mockCreatorWallet.lifetime, true)],
              ["Sparkr fees in this statement", money(payouts.reduce((n, p) => n + p.fee, 0), true)],
            ],
          },
          {
            title: "Movements",
            columns: ["Date", "Description", "Status", "Gross", "Fee", "Net"],
            rows: payouts.map((p) => [
              p.date,
              p.kind === "withdrawal" ? p.title : `${p.title} · ${p.business}`,
              STATUS[p.status].label,
              money(p.gross, true),
              p.fee ? `-${money(p.fee, true)}` : "—",
              `${p.kind === "withdrawal" ? "-" : "+"}${money(p.net, true)}`,
            ]),
          },
        ],
        footnote: `Payouts go to ${mockCreatorWallet.payoutMethod}. Sparkr's fee is taken before you're paid; amounts are in USD.`,
      });
    } catch {
      toast.error("Couldn't create the PDF", "Try again in a moment.");
    } finally {
      setPrinting(false);
    }
  };
  useHeaderButton(navigation, { label: printing ? "Preparing…" : "Statement", icon: "document-text-outline", onPress: statement });

  return (
    // The bank card tops the page (it scrolls with it, above the section chips); the sections
    // follow flat, as on the business Wallet.
    <Screen bandContent={<BankCard balance={balance} holder={profile.handle} holderDetail={profile.name} />} jumpLinks={SECTIONS.filter((x) => x.key !== "pending" || incoming.length > 0)}>
      {incoming.length > 0 ? (
        <Section id="pending" title="On the way" help={PAYOUT_HELP}>
          <View className="gap-3">
            {incoming.map((p) => (
              <IncomingCard key={p.id} payout={p} onOpen={() => setDetail(p)} />
            ))}
          </View>
        </Section>
      ) : null}

      <Section id="cashout" title="Cash out">
        <View className="flex-row gap-2">
          {PRESETS.map((a) => (
            <Button
              key={a}
              size="sm"
              variant={preset === a ? "default" : "secondary"}
              className="flex-1 px-1"
              disabled={a > balance}
              onPress={() => {
                setPreset(a);
                setCustom("");
              }}
              accessibilityState={{ selected: preset === a }}
            >
              <Text>{money(a)}</Text>
            </Button>
          ))}
          <Button
            size="sm"
            variant={preset === "all" ? "default" : "secondary"}
            className="flex-1 px-1"
            onPress={() => {
              setPreset("all");
              setCustom("");
            }}
            accessibilityState={{ selected: preset === "all" }}
          >
            <Text>All</Text>
          </Button>
        </View>
        <Field
          label="Custom amount"
          hint="e.g. 75"
          keyboardType="decimal-pad"
          value={custom}
          onChangeText={(v) => {
            setCustom(v.replace(/[^0-9.]/g, ""));
            setPreset(null);
          }}
          error={amountError}
          helper={`Any amount from ${money(MIN_CASH_OUT)} up to ${money(balance, true)}.`}
          className="mt-2"
        />
        <Button className="mt-4" onPress={() => setReview(true)} disabled={!canCashOut}>
          <Text>{canCashOut ? `Cash out ${money(amount, true)}` : "Cash out"}</Text>
        </Button>
      </Section>

      <Section id="account" title="Payout account" action={<LinkButton label="Manage" onPress={() => notYet("Payout account", "Changing the bank account needs Stripe Connect on the backend.")} />}>
        <ListRow icon="business-outline" title={mockCreatorWallet.payoutMethod} subtitle="Connected through Stripe · verified" right={<Badge tone="success" label="Active" />} last />
      </Section>

      <Section id="activity" title="Transactions">
        {/* Plain ledger, as on the business Wallet: a small grey day label, then that day's movements. */}
        {days.length === 0 ? (
          <EmptyState icon="receipt-outline" title="Nothing yet" detail="Payouts and cash-outs show up here." />
        ) : (
          <View className="gap-5">
            {days.map((day) => (
              <View key={day.date}>
                <Text className="text-xs text-textMuted">{day.date}</Text>
                {day.items.map((p) => (
                  <LedgerRow key={p.id} payout={p} onPress={() => setDetail(p)} />
                ))}
              </View>
            ))}
          </View>
        )}
      </Section>

      <ReviewCashOutSheet
        visible={review}
        amount={amount}
        balance={balance}
        onClose={() => setReview(false)}
        onSent={() => {
          cashOut(Math.round(amount * 100) / 100);
          setReview(false);
          setPreset("all");
          setCustom("");
          toast.success(`${money(amount, true)} on its way`, "Arrives in 1–2 business days.");
        }}
      />
      <PayoutSheet payout={detail} onClose={() => setDetail(null)} />
    </Screen>
  );
}

/** One movement in the flat ledger: the row itself is the hit target for its breakdown. Direction
 *  is the only thing the glyph says: money in (green) or out (coral). */
function LedgerRow({ payout: p, onPress }: { payout: CreatorPayout; onPress: () => void }) {
  const out = p.kind === "withdrawal";
  return (
    <Button
      variant="ghost"
      className="h-auto flex-row items-center justify-start gap-0 px-0 py-3 rounded-none active:bg-muted"
      android_ripple={{ color: "transparent" }}
      onPress={onPress}
      accessibilityLabel={`${p.title}, ${money(p.net, true)}`}
    >
      <View className="mr-3 w-7 items-center">
        <Icon name={out ? "arrow-up-outline" : "arrow-down-outline"} size={22} color={toneColors(out ? "warning" : "success").fg} />
      </View>
      <View className="flex-1">
        <Text className="text-[15px] font-semibold leading-[21px]" numberOfLines={1}>
          {out ? p.title : p.business}
        </Text>
        <Text className="text-xs text-textMuted leading-4">{p.time}</Text>
      </View>
      {/* Cash-outs read as plain ink with no sign; the coral arrow already says it went out. */}
      <Text className={cn("ml-3 text-[15px] font-bold", out ? "text-text" : "text-green")}>
        {out ? "" : "+"}
        {money(p.net, true)}
      </Text>
    </Button>
  );
}

/** One payment on its way, with what the business paid and what the creator keeps. */
function IncomingCard({ payout, onOpen }: { payout: CreatorPayout; onOpen: () => void }) {
  const s = STATUS[payout.status];
  return (
    <Card>
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <Text className="text-[15px] font-bold leading-[21px]">{payout.title}</Text>
          <Text className="text-xs text-textMuted mt-0.5">
            {payout.business} · {payout.kind === "event" ? "Event commission" : "Campaign"}
          </Text>
        </View>
        <Badge tone={s.tone} label={s.label} />
      </View>
      <View className="flex-row items-center justify-between mt-4">
        <Text className="text-xl font-extrabold">{money(payout.net, true)}</Text>
        <LinkButton label="Details" onPress={onOpen} />
      </View>
    </Card>
  );
}

/** Checkout for a cash-out: the amount, where it goes, when it lands, then Send. */
function ReviewCashOutSheet({ visible, amount, balance, onClose, onSent }: { visible: boolean; amount: number; balance: number; onClose: () => void; onSent: () => void }) {
  const [sending, setSending] = useState(false);
  const send = () => {
    setSending(true);
    // Stands in for the Stripe transfer; the real call lands with the backend.
    setTimeout(() => {
      setSending(false);
      onSent();
    }, 700);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Review cash-out"
      footer={
        <Button onPress={send} disabled={sending}>
          <Text>{sending ? "Sending…" : `Cash out ${money(amount, true)}`}</Text>
        </Button>
      }
    >
      <DetailRows
        className="pb-2"
        rows={[
          ["Cashing out", money(amount, true)],
          ["Send to", mockCreatorWallet.payoutMethod],
          ["Fee", "Free"],
          ["Arrives", "In 1–2 business days"],
          ["Balance after", money(Math.max(0, balance - amount), true)],
        ]}
      />
    </BottomSheet>
  );
}

/** The breakdown behind one movement: what the business paid, Sparkr's cut and what you got. */
function PayoutSheet({ payout, onClose }: { payout: CreatorPayout | null; onClose: () => void }) {
  const out = payout?.kind === "withdrawal";
  return (
    <BottomSheet
      visible={!!payout}
      onClose={onClose}
      title={payout?.title ?? ""}
      subtitle={payout ? (out ? `Cash-out · ${payout.time}` : `${payout.business} · ${payout.kind === "event" ? "Event commission" : "Campaign"} · ${payout.time}`) : undefined}
      footer={
        <Button variant="secondary" onPress={onClose}>
          <Text>Done</Text>
        </Button>
      }
    >
      {payout ? (
        <DetailRows
          className="pb-2"
          rows={
            out
              ? [
                  ["Sent to", mockCreatorWallet.payoutMethod],
                  ["Fee", "Free"],
                  ["Cashed out", money(payout.net, true)],
                ]
              : [
                  [payout.kind === "event" ? "Ticket commission" : "Business paid", money(payout.gross, true)],
                  ["Sparkr fee", payout.fee ? `−${money(payout.fee, true)}` : "None"],
                  ["You receive", money(payout.net, true)],
                  ["Timing", payout.status === "processing" ? `Lands ${payout.date}` : "Within 72h of approval"],
                ]
          }
        />
      ) : null}
    </BottomSheet>
  );
}
