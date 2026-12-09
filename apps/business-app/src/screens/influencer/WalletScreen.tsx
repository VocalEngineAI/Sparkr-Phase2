import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockCreatorWallet, type CreatorPayout } from "@sparkr/shared";
import { BankCard } from "../../components/business/BankCard";
import { BottomSheet } from "../../components/business/BottomSheet";
import Field from "../../components/business/Field";
import { useToast } from "../../components/business/Toast";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  IconTile,
  InfoBanner,
  LinkButton,
  money,
  notYet,
  Screen,
  Section,
  Text,
  useHeaderButton,
  type JumpLink,
  type Tone,
} from "../../components/business/kit";
import { useInfluencer } from "../../context/InfluencerContext";
import { downloadReportPdf } from "../../lib/report";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Wallet (Feature 22), laid out like the business Wallet so both roles' money reads the same:
// the gradient bank card in the band, then what's on the way (approved posts are paid from
// the business's Sparkr wallet within 72 hours, minus Sparkr's fee), cash-out to the
// connected Stripe account (the business side's Top up, in reverse), the payout account,
// and a flat day-by-day ledger whose rows open their breakdown. Event commissions land here too.

/** Smallest cash-out Stripe will send. */
const MIN_CASH_OUT = 10;
const PRESETS = [50, 100, 200] as const;

const SECTIONS: JumpLink[] = [
  { key: "pending", icon: "time-outline", label: "On the way" },
  { key: "cashout", icon: "arrow-up-circle-outline", label: "Cash out" },
  { key: "account", icon: "business-outline", label: "Payout account" },
  { key: "activity", icon: "swap-vertical-outline", label: "Activity" },
];

const STATUS: Record<CreatorPayout["status"], { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "success" },
  processing: { label: "Processing", tone: "accent" },
  pending: { label: "Awaiting approval", tone: "neutral" },
};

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
  const [help, setHelp] = useState(false);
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
              ["Lifetime earnings", money(mockCreatorWallet.lifetime)],
            ],
          },
          {
            title: "Movements",
            rows: payouts.map((p) => [`${p.date} · ${p.title}${p.kind === "withdrawal" ? "" : ` · ${p.business}`} · ${STATUS[p.status].label}`, `${p.kind === "withdrawal" ? "-" : "+"}${money(p.net, true)}`] as [string, string]),
          },
        ],
      });
    } catch {
      toast.error("Couldn't create the PDF", "Try again in a moment.");
    } finally {
      setPrinting(false);
    }
  };
  useHeaderButton(navigation, { label: printing ? "Preparing…" : "Statement", icon: "document-text-outline", onPress: statement });

  return (
    // As on the business Wallet: the bank card sits inside the full band, and the page starts
    // below the band edge rather than lifting over it.
    <Screen
      hero={
        <BankCard
          label="Available to cash out"
          balance={balance}
          holder={profile.handle}
          holderDetail={profile.name}
        />
      }
      overlap={false}
      jumpLinks={SECTIONS.filter((x) => x.key !== "pending" || incoming.length > 0)}
    >
      {incoming.length > 0 ? (
        <Section
          id="pending"
          title="On the way"
          subtitle={money(onTheWay, true)}
          action={
            <Button variant="ghost" size="icon" className="w-8 h-8 -mr-1" onPress={() => setHelp(true)} accessibilityLabel="How payouts work">
              <Ionicons name="information-circle-outline" size={22} color={colors.textMuted} />
            </Button>
          }
        >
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
          <Ionicons name="arrow-up-circle-outline" size={17} color={colors.onPrimary} />
          <Text>{canCashOut ? `Cash out ${money(amount, true)}` : "Cash out"}</Text>
        </Button>
        <Text className="text-xs text-textMuted mt-3 leading-4">
          Cash-outs are free and arrive in 1–2 business days. Money that's on the way can be cashed out once it lands.
        </Text>
      </Section>

      <Section id="account" title="Payout account" action={<LinkButton label="Manage" onPress={() => notYet("Payout account", "Changing the bank account needs Stripe Connect on the backend.")} />}>
        <View className="flex-row items-center">
          <View className="mr-3">
            <IconTile icon="business" tone="primary" size={40} />
          </View>
          <View className="flex-1">
            <Text className="text-[15px] font-semibold leading-[21px]">{mockCreatorWallet.payoutMethod}</Text>
            <Text className="text-xs text-textMuted leading-4">Connected through Stripe · verified</Text>
          </View>
          <Badge tone="success" label="Active" icon="checkmark" />
        </View>
      </Section>

      <Section id="activity" title="Activity">
        {/* Plain ledger, as on the business Wallet: a small grey day label, then that day's movements. */}
        {days.length === 0 ? (
          <EmptyState icon="receipt-outline" title="Nothing yet" detail="Payouts and cash-outs show up here." />
        ) : (
          <View className="gap-5">
            {days.map((day) => (
              <View key={day.date}>
                <Text className="text-xs text-textMuted">{day.date}</Text>
                {day.items.map((p) => {
                  const out = p.kind === "withdrawal";
                  return (
                    // The ledger is deliberately flat (no cards, no rules), so the row itself is
                    // the hit target for its breakdown rather than a ListRow card.
                    <Pressable
                      key={p.id}
                      onPress={() => setDetail(p)}
                      className="flex-row items-center py-3 active:opacity-60"
                      accessibilityRole="button"
                      accessibilityLabel={`${p.title}, ${money(p.net, true)}`}
                    >
                      {/* Direction is the only thing the icon says: money in (green) or out (coral). */}
                      <View className="mr-3">
                        <IconTile icon={out ? "arrow-up" : "arrow-down"} tone={out ? "warning" : "success"} size={40} rotate={45} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-[15px] font-semibold leading-[21px]" numberOfLines={1}>
                          {p.title}
                        </Text>
                        <Text className="text-xs text-textMuted leading-4" numberOfLines={1}>
                          {out ? (p.status === "paid" ? "Sent to your bank" : "On its way to your bank") : `${p.business} · ${p.kind === "event" ? "Event commission" : "Campaign"}`}
                        </Text>
                      </View>
                      {/* Cash-outs read as plain ink with no sign; the coral arrow already says it went out. */}
                      <Text className={`ml-3 text-[15px] font-bold ${out ? "text-text" : "text-green"}`}>
                        {out ? "" : "+"}
                        {money(p.net, true)}
                      </Text>
                    </Pressable>
                  );
                })}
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
      <PayoutHelpSheet visible={help} onClose={() => setHelp(false)} />
    </Screen>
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
        <View>
          <Text className="text-xl font-extrabold">{money(payout.net, true)}</Text>
          <Text className="text-xs text-textMuted">
            {payout.fee ? `${money(payout.gross)} minus ${money(payout.fee)} Sparkr fee` : "No fee"} · {payout.status === "processing" ? `lands ${payout.date}` : "within 72h of approval"}
          </Text>
        </View>
        <LinkButton label="Details" onPress={onOpen} />
      </View>
    </Card>
  );
}

/** Checkout for a cash-out: the amount, where it goes, when it lands, then Send. */
function ReviewCashOutSheet({
  visible,
  amount,
  balance,
  onClose,
  onSent,
}: {
  visible: boolean;
  amount: number;
  balance: number;
  onClose: () => void;
  onSent: () => void;
}) {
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
      subtitle="Sent to your connected bank account"
      footer={
        <Button onPress={send} disabled={sending}>
          <Text>{sending ? "Sending…" : `Cash out ${money(amount, true)}`}</Text>
        </Button>
      }
    >
      <Row label="Cashing out" value={money(amount, true)} bold />
      <Row label="Send to" value={mockCreatorWallet.payoutMethod} />
      <Row label="Fee" value="Free" />
      <Row label="Arrives" value="In 1–2 business days" />
      <Row label="Balance after" value={money(Math.max(0, balance - amount), true)} />
      <Text className="text-xs text-textMuted mt-3 leading-4">
        Sparkr never holds your money: payouts go straight from Stripe to your bank, with a receipt in Activity.
      </Text>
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
      subtitle={payout ? (out ? `Cash-out · ${payout.date}` : `${payout.business} · ${payout.date}`) : undefined}
      footer={
        <Button variant="secondary" onPress={onClose}>
          <Text>Done</Text>
        </Button>
      }
    >
      {payout ? (
        <>
          {out ? (
            <>
              <Row label="Sent to" value={mockCreatorWallet.payoutMethod} />
              <Row label="Fee" value="Free" />
              <Row label="Cashed out" value={money(payout.net, true)} bold />
            </>
          ) : (
            <>
              <Row label={payout.kind === "event" ? "Ticket commission" : "Business paid"} value={money(payout.gross, true)} />
              <Row label="Sparkr fee" value={payout.fee ? `−${money(payout.fee, true)}` : "None"} />
              <Row label="You receive" value={money(payout.net, true)} bold />
            </>
          )}
          <View className="flex-row items-center justify-between py-3">
            <Text className="text-sm text-textMuted">Status</Text>
            <Badge tone={STATUS[payout.status].tone} label={STATUS[payout.status].label} />
          </View>
        </>
      ) : null}
    </BottomSheet>
  );
}

// What the ⓘ next to "On the way" explains (docs/05, docs/08).
const PAYOUT_HELP: { title: string; text: string }[] = [
  { title: "Paid within 72 hours", text: "When the business approves your post, they pay from their Sparkr wallet within 72 hours and it lands here as available." },
  { title: "Sparkr's fee comes off first", text: "10% on campaigns under $100, 15% from $100 to $300, and 20% above that. Event commissions and barter campaigns have no fee." },
  { title: "Cash out any time", text: "Send any amount from $10 to your bank through Stripe. It's free and arrives in 1–2 business days." },
];

function PayoutHelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="How payouts work" subtitle="From approved post to your bank">
      <View className="pb-3">
        {PAYOUT_HELP.map((h, i) => (
          <View key={h.title} className={`py-3.5${i > 0 ? " border-t border-border" : ""}`}>
            <Text className="font-bold">{h.title}</Text>
            <Text className="text-sm text-textMuted mt-0.5 leading-5">{h.text}</Text>
          </View>
        ))}
      </View>
      <InfoBanner text="Barter campaigns pay in dining or service credit at the business, so they don't show up in your wallet." />
    </BottomSheet>
  );
}

/** Flat label · value line, the shape every sheet here lists its numbers in. */
function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <View className="flex-row items-center justify-between py-3 border-b border-border">
      <Text className="text-sm text-textMuted">{label}</Text>
      <Text className={`text-[15px] ${bold ? "font-bold" : "font-semibold"}`}>{value}</Text>
    </View>
  );
}
