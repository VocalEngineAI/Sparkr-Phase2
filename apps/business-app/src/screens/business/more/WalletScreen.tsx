import React, { useRef, useState } from "react";
import { Pressable, ScrollView, View, type LayoutChangeEvent, type ScrollViewInstance } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import { mockBusiness, mockWalletTopUps, splitPayout, type PaymentMethod, type WalletDue, type WalletTransaction } from "@sparkr/shared";
import { BottomSheet } from "../../../components/business/BottomSheet";
import { DatePickerSheet, formatDate, isoDate } from "../../../components/business/DateTimeSheets";
import Field from "../../../components/business/Field";
import { PickerSheet, SelectField } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GUTTER,
  IconTile,
  InfoBanner,
  LinkButton,
  money,
  notYet,
  Screen,
  Section,
  Text,
  useHeaderButton,
  type IconName,
} from "../../../components/business/kit";
import { cardLabel, useWallet } from "../../../context/WalletContext";
import { downloadReportPdf, type Report } from "../../../lib/report";
import type { MoreScreenProps } from "../../../navigation/businessTypes";

// Business wallet (slides 10, 47): non-refundable top-ups fund campaigns, add-ons, SMS
// bundles, sponsored placements and AI features, and an approved paid campaign has to be
// paid out of it within 72 hours. Laid out like the sample's Wallet: a coral balance card
// in the band, then what's due, top-up, the cards on file and the ledger — which prints as
// a PDF account statement and holds the automatic invoice behind every movement.

/** Smallest top-up we take. */
const MIN_TOP_UP = 10;
/** Breathing room left above a section when a jump link scrolls to it (the heading's own
 *  12px padding does the rest). */
const JUMP_GAP = 12;
/** Below this the wallet warns, before campaigns and sends start failing. */
const LOW_BALANCE = 250;

/** The jump links above the page, in page order; "due" only shows when something is owed. */
type SectionKey = "due" | "topup" | "cards" | "transactions";
const SECTIONS: { key: SectionKey; icon: IconName; label: string }[] = [
  { key: "due", icon: "alarm-outline", label: "Due now" },
  { key: "topup", icon: "add-circle-outline", label: "Top up" },
  { key: "cards", icon: "card-outline", label: "Cards" },
  { key: "transactions", icon: "swap-vertical-outline", label: "Transactions" },
];

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-05" → "Today" / "Yesterday" / "Dec 5" — the ledger's day label. */
function dayLabel(iso: string) {
  if (iso === isoDate(new Date())) return "Today";
  if (iso === isoDate(new Date(Date.now() - 86400000))) return "Yesterday";
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTH[m - 1]} ${d}`;
}

export default function WalletScreen({ navigation }: MoreScreenProps<"Wallet">) {
  const { balance, transactions, dues, methods, topUp, payDue } = useWallet();
  const toast = useToast();

  // Either a preset is picked, or the user types their own amount.
  const [preset, setPreset] = useState<number | null>(mockWalletTopUps[1]);
  const [custom, setCustom] = useState("");
  const [review, setReview] = useState(false);
  const [paying, setPaying] = useState<WalletDue | null>(null);
  const [detail, setDetail] = useState<WalletTransaction | null>(null);
  const [cardsOpen, setCardsOpen] = useState(false);
  const [duesHelp, setDuesHelp] = useState(false);
  const [active, setActive] = useState<SectionKey | null>(null);

  // Jump links: each section reports its offset inside the content block, and the content
  // block reports where it starts under the band, so a tap can scroll straight to it.
  const scroll = useRef<ScrollViewInstance>(null);
  const contentTop = useRef(0);
  const offsets = useRef<Partial<Record<SectionKey, number>>>({});
  const onSectionLayout = (key: SectionKey) => (e: LayoutChangeEvent) => {
    offsets.current[key] = e.nativeEvent.layout.y;
  };
  const jumpTo = (key: SectionKey) => {
    setActive(key);
    const y = offsets.current[key];
    // Leave the heading a gap under the blue header instead of pinning it to the very top.
    if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, contentTop.current + y - JUMP_GAP), animated: true });
  };
  const [statementOpen, setStatementOpen] = useState(false);

  useHeaderButton(navigation, { label: "Statement", icon: "document-text-outline", onPress: () => setStatementOpen(true) });

  const typed = Number(custom);
  const amount = preset ?? (custom && Number.isFinite(typed) ? typed : 0);
  const tooSmall = preset === null && !!custom && amount < MIN_TOP_UP;

  const owed = dues.reduce((n, d) => n + d.amount, 0);
  const short = owed > balance;
  const defaultCard = methods.find((m) => m.isDefault) ?? methods[0];

  // One list, grouped by day: a small grey date, that day's movements under it.
  const days = transactions.reduce<{ date: string; items: WalletTransaction[] }[]>((acc, t) => {
    const day = acc[acc.length - 1];
    if (day && day.date === t.date) day.items.push(t);
    else acc.push({ date: t.date, items: [t] });
    return acc;
  }, []);

  return (
    // The balance card sits inside the full blue band (the sample's wallet), and the page
    // starts below the band edge rather than lifting over it.
    <Screen
      ref={scroll}
      hero={<BalanceCard balance={balance} />}
      overlap={false}
      onContentLayout={(e) => (contentTop.current = e.nativeEvent.layout.y)}
    >

      {/* Section chips (jump links) — the same pills the Google screen uses: white on the
          page, filled primaryDeep once you're in that section. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -GUTTER }}
        contentContainerStyle={{ paddingHorizontal: GUTTER, gap: 8, paddingVertical: 6 }}
      >
        {SECTIONS.filter((x) => x.key !== "due" || dues.length > 0).map((x) => {
          const on = active === x.key;
          return (
            <Button
              key={x.key}
              variant="ghost"
              className={
                on
                  ? "h-9 rounded-full px-4 py-0 gap-1.5 bg-primaryDeep active:bg-primaryDark"
                  : "h-9 rounded-full px-4 py-0 gap-1.5 bg-surface active:bg-muted"
              }
              onPress={() => jumpTo(x.key)}
              accessibilityState={{ selected: on }}
            >
              <Ionicons name={x.icon} size={18} color={on ? colors.white : colors.textMuted} />
              <Text className={on ? "text-sm font-semibold text-white" : "text-sm font-semibold text-text"}>{x.label}</Text>
            </Button>
          );
        })}
      </ScrollView>

      {short ? (
        <InfoBanner
          tone="warning"
          icon="alert-circle"
          text={`${money(owed)} is due and your balance is ${money(balance)}. Top up to pay on time.`}
        />
      ) : balance < LOW_BALANCE ? (
        <InfoBanner
          tone="warning"
          icon="battery-half"
          text={`Your balance is low (${money(balance)}). Campaigns and SMS sends stop when it runs out.`}
        />
      ) : null}

      {dues.length > 0 ? (
        <View onLayout={onSectionLayout("due")}>
          <Section
            title="Due now"
            action={
              <Button
                variant="ghost"
                size="icon"
                className="w-8 h-8 -mr-1"
                onPress={() => setDuesHelp(true)}
                accessibilityLabel="How campaign payments work"
              >
                <Ionicons name="information-circle-outline" size={22} color={colors.textMuted} />
              </Button>
            }
          >
            <View className="gap-3">
              {dues.map((due) => (
                <DueCard key={due.id} due={due} canPay={due.amount <= balance} onPay={() => setPaying(due)} />
              ))}
            </View>
          </Section>
        </View>
      ) : null}

      <View onLayout={onSectionLayout("topup")}>
        <Section title="Top up">
          <View className="flex-row gap-2">
            {mockWalletTopUps.map((a) => (
              <Button
                key={a}
                size="sm"
                variant={preset === a ? "default" : "secondary"}
                className="flex-1 px-1"
                onPress={() => {
                  setPreset(a);
                  setCustom("");
                }}
                accessibilityState={{ selected: preset === a }}
              >
                <Text>{money(a)}</Text>
              </Button>
            ))}
          </View>
          <Field
            label="Custom amount"
            hint="e.g. 750"
            keyboardType="number-pad"
            value={custom}
            onChangeText={(v) => {
              setCustom(v.replace(/[^0-9]/g, ""));
              setPreset(null);
            }}
            error={tooSmall ? `Minimum top-up is ${money(MIN_TOP_UP)}` : null}
            helper={`Any amount from ${money(MIN_TOP_UP)} up.`}
            className="mt-2"
          />
          <Button className="mt-4" onPress={() => setReview(true)} disabled={amount < MIN_TOP_UP}>
            <Text>{amount >= MIN_TOP_UP ? `Add ${money(amount)}` : "Add funds"}</Text>
          </Button>
          <Text className="text-xs text-textMuted mt-3 leading-4">
            Top-ups are non-refundable. Your balance pays for campaigns, add-ons, SMS bundles and AI features.
          </Text>
        </Section>
      </View>

      <View onLayout={onSectionLayout("cards")}>
        <Section title="Cards" action={<LinkButton label="Manage" onPress={() => setCardsOpen(true)} />}>
          <View className="flex-row items-center">
            <View className="mr-3">
              <IconTile icon="card" tone="primary" size={40} />
            </View>
            <View className="flex-1">
              <Text className="text-[15px] font-semibold leading-[21px]">{defaultCard ? cardLabel(defaultCard) : "No card on file"}</Text>
              <Text className="text-xs text-textMuted leading-4">
                {defaultCard ? `Charged for top-ups · expires ${defaultCard.expiry}` : "Add a card to top up"}
              </Text>
            </View>
            {methods.length > 1 ? <Badge tone="neutral" label={`+${methods.length - 1} more`} /> : null}
          </View>
        </Section>
      </View>

      <View onLayout={onSectionLayout("transactions")}>
        <Section title="Transactions">
          {/* Plain ledger: a small grey day label, then that day's movements with time and amount. */}
          {transactions.length === 0 ? (
            <EmptyState icon="receipt-outline" title="Nothing yet" detail="Top-ups and charges show up here." />
          ) : (
            <View className="gap-5">
              {days.map((day) => (
                <View key={day.date}>
                  <Text className="text-xs text-textMuted">{dayLabel(day.date)}</Text>
                  {day.items.map((t) => (
                    // The ledger is deliberately flat (no cards, no rules), so the row itself is
                    // the hit target for its invoice rather than a ListRow card.
                    <Pressable
                      key={t.id}
                      onPress={() => setDetail(t)}
                      className="flex-row items-center py-3 active:opacity-60"
                      accessibilityRole="button"
                      accessibilityLabel={`${t.title}, ${money(Math.abs(t.amount))}`}
                    >
                      {/* Direction is the only thing the icon says: money in (green) or out (coral). */}
                      <View className="mr-3">
                        <IconTile
                          icon={t.amount > 0 ? "arrow-down" : "arrow-up"}
                          tone={t.amount > 0 ? "success" : "warning"}
                          size={40}
                          rotate={45}
                        />
                      </View>
                      <View className="flex-1">
                        <Text className="text-[15px] font-semibold leading-[21px]" numberOfLines={1}>
                          {t.title}
                        </Text>
                        <Text className="text-xs text-textMuted leading-4">{t.time}</Text>
                      </View>
                      {/* Spend reads as plain ink with no sign; the coral arrow already says it went out. */}
                      <Text className={`ml-3 text-[15px] font-bold ${t.amount > 0 ? "text-green" : "text-text"}`}>
                        {t.amount > 0 ? "+" : ""}
                        {money(Math.abs(t.amount), true)}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ))}
            </View>
          )}
        </Section>
      </View>

      <ReviewTopUpSheet
        visible={review}
        amount={amount}
        methods={methods}
        onClose={() => setReview(false)}
        onPaid={(method) => {
          topUp(amount, method);
          setReview(false);
          toast.success(`${money(amount)} added`, `Charged to ${cardLabel(method)}.`);
        }}
      />

      <PayDueSheet
        due={paying}
        balance={balance}
        onClose={() => setPaying(null)}
        onPaid={(due) => {
          payDue(due);
          setPaying(null);
          toast.success(`${due.handle} paid`, `${money(due.amount)} came out of your wallet.`);
        }}
      />

      <TransactionSheet transaction={detail} onClose={() => setDetail(null)} />
      <CardsSheet visible={cardsOpen} onClose={() => setCardsOpen(false)} />
      <DuesHelpSheet visible={duesHelp} onClose={() => setDuesHelp(false)} />
      <StatementSheet visible={statementOpen} onClose={() => setStatementOpen(false)} />
    </Screen>
  );
}

// What the ⓘ next to "Due now" explains: the rules behind these payments (docs/03, docs/08).
const DUES_HELP: { title: string; text: string }[] = [
  { title: "Paid within 72 hours", text: "Once you approve an influencer's post, the campaign is paid from your wallet within 72 hours. Reminders keep coming until it is, and repeat offenders can be disabled." },
  { title: "Sparkr's fee comes out of it", text: "The influencer keeps the rest: 10% on campaigns under $100, 15% from $100 to $300, and 20% above that. Barter campaigns are free." },
  { title: "Top up before it's due", text: "If your balance won't cover a payment, the Pay button waits until you top up. Cancelling a campaign is always free — but a paid post can't be unpaid." },
];

function DuesHelpSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="Campaign payments" subtitle="How this section works">
      <View className="pb-3">
        {DUES_HELP.map((h, i) => (
          <View key={h.title} className={`py-3.5${i > 0 ? " border-t border-border" : ""}`}>
            <Text className="font-bold">{h.title}</Text>
            <Text className="text-sm text-textMuted mt-0.5 leading-5">{h.text}</Text>
          </View>
        ))}
      </View>
    </BottomSheet>
  );
}

/** One approved campaign waiting to be paid, with the split the business is paying for. */
function DueCard({ due, canPay, onPay }: { due: WalletDue; canPay: boolean; onPay: () => void }) {
  return (
    <Card>
      <View className="flex-row items-start justify-between gap-3">
        <Text className="flex-1 text-[15px] font-bold leading-[21px]">
          {due.campaign} · {due.handle}
        </Text>
        <Badge tone={due.hoursLeft <= 24 ? "warning" : "neutral"} label={`${due.hoursLeft}h left`} />
      </View>
      <View className="flex-row items-center justify-between mt-4">
        <Text className="text-xl font-extrabold">{money(due.amount)}</Text>
        <Button size="sm" onPress={onPay} disabled={!canPay}>
          <Text>{canPay ? "Pay now" : "Top up first"}</Text>
        </Button>
      </View>
    </Card>
  );
}

/**
 * Checkout for a top-up: the amount, the card it goes on, then Pay. A sheet rather than a
 * native alert because the card is part of the decision and the charge has a pending state.
 */
function ReviewTopUpSheet({
  visible,
  amount,
  methods,
  onClose,
  onPaid,
}: {
  visible: boolean;
  amount: number;
  methods: PaymentMethod[];
  onClose: () => void;
  onPaid: (method: PaymentMethod) => void;
}) {
  const [methodId, setMethodId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [charging, setCharging] = useState(false);

  const method = methods.find((m) => m.id === methodId) ?? methods.find((m) => m.isDefault) ?? methods[0];

  const pay = () => {
    if (!method) return;
    setCharging(true);
    // Stands in for the card charge; the real call lands with the backend.
    setTimeout(() => {
      setCharging(false);
      onPaid(method);
    }, 700);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Review top-up"
      subtitle="Non-refundable, and spendable right away"
      footer={
        <Button onPress={pay} disabled={!method || charging}>
          <Text>{charging ? "Charging card…" : `Pay ${money(amount)}`}</Text>
        </Button>
      }
    >
      <Row label="Adding to wallet" value={money(amount)} bold />
      <SelectField
        label="Pay with"
        value={method ? cardLabel(method) : undefined}
        placeholder="Choose a card"
        onPress={() => setPickerOpen(true)}
      />
      <Text className="text-xs text-textMuted mt-3 leading-4">
        Your card is charged directly — Sparkr never holds your money — and the receipt is invoiced automatically.
      </Text>

      {/* The card picker stacks inside this sheet (iOS shows one modal tree at a time) */}
      <PickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Pay with"
        value={method?.id ?? null}
        options={methods.map((m) => ({ key: m.id, label: cardLabel(m), description: `Expires ${m.expiry}`, icon: "card" as const }))}
        onSelect={setMethodId}
      />
    </BottomSheet>
  );
}

/** Paying an approved campaign out of the balance, with the fee split spelled out. */
function PayDueSheet({
  due,
  balance,
  onClose,
  onPaid,
}: {
  due: WalletDue | null;
  balance: number;
  onClose: () => void;
  onPaid: (due: WalletDue) => void;
}) {
  const [paying, setPaying] = useState(false);
  const split = due ? splitPayout(due.amount) : null;

  const pay = () => {
    if (!due) return;
    setPaying(true);
    setTimeout(() => {
      setPaying(false);
      onPaid(due);
    }, 600);
  };

  return (
    <BottomSheet
      visible={!!due}
      onClose={onClose}
      title={due ? `Pay ${due.handle}` : "Pay"}
      subtitle={due ? `${due.campaign} · approved ${formatDate(due.approvedOn)}` : undefined}
      footer={
        <Button onPress={pay} disabled={paying || !due}>
          <Text>{paying ? "Paying…" : due ? `Pay ${money(due.amount)} from wallet` : "Pay"}</Text>
        </Button>
      }
    >
      {due && split ? (
        <>
          <Row label={`Paid to ${due.handle}`} value={money(split.influencer)} />
          <Row label={`Sparkr fee (${split.pct}%)`} value={money(split.fee)} />
          <Row label="Total from wallet" value={money(due.amount)} bold />
          <Row label="Balance after" value={money(balance - due.amount)} />
          <Text className="text-xs text-textMuted mt-3 leading-4">
            Paying completes the campaign. Cancelling is free for you, but a paid post can't be unpaid.
          </Text>
        </>
      ) : null}
    </BottomSheet>
  );
}

/** The automatic invoice behind one movement: what it was, how it split, and a PDF of it. */
function TransactionSheet({ transaction, onClose }: { transaction: WalletTransaction | null; onClose: () => void }) {
  const [printing, setPrinting] = useState(false);
  const toast = useToast();

  const download = async () => {
    if (!transaction) return;
    setPrinting(true);
    try {
      await downloadReportPdf({
        business: mockBusiness.name,
        title: `Invoice ${transaction.invoice}`,
        period: `${formatDate(transaction.date)} · ${transaction.time}`,
        sections: [
          {
            title: transaction.title,
            rows: [
              ...(transaction.breakdown ?? []).map((b) => [b.label, money(b.amount)] as [string, string]),
              ...(transaction.method ? ([["Paid with", transaction.method]] as [string, string][]) : []),
              [transaction.amount > 0 ? "Added to wallet" : "Charged to wallet", money(Math.abs(transaction.amount))],
            ],
          },
        ],
      });
      onClose();
    } catch {
      toast.error("Couldn't create the PDF", "Try again in a moment.");
    } finally {
      setPrinting(false);
    }
  };

  return (
    <BottomSheet
      visible={!!transaction}
      onClose={onClose}
      title={transaction?.invoice ?? ""}
      subtitle={transaction ? `${formatDate(transaction.date)}, ${transaction.time}` : undefined}
      footer={
        <Button variant="secondary" onPress={download} disabled={printing}>
          <Text>{printing ? "Preparing PDF…" : "Download invoice"}</Text>
        </Button>
      }
    >
      {transaction ? (
        <>
          {(transaction.breakdown ?? []).map((b) => (
            <Row key={b.label} label={b.label} value={money(b.amount)} />
          ))}
          {transaction.method ? <Row label="Paid with" value={transaction.method} /> : null}
          <Row
            label={transaction.amount > 0 ? "Added to wallet" : "Charged to wallet"}
            value={money(Math.abs(transaction.amount))}
            bold
          />
        </>
      ) : null}
    </BottomSheet>
  );
}

/** Cards on file: pick the one that gets charged, drop one, add another. */
function CardsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { methods, setDefaultMethod, removeMethod } = useWallet();
  const [acting, setActing] = useState<PaymentMethod | null>(null);
  const toast = useToast();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Cards"
      subtitle="The default card is charged for top-ups"
      footer={
        <Button variant="secondary" onPress={() => notYet("Add a card", "Card entry needs the payment provider on the backend.")}>
          <Text>Add a card</Text>
        </Button>
      }
    >
      {methods.map((m) => (
        // Flat rows with a hairline, like every other settings list; the sheet is the card.
        <Pressable
          key={m.id}
          onPress={() => setActing(m)}
          className="flex-row items-center py-3 border-b border-border active:opacity-60"
          accessibilityRole="button"
          accessibilityLabel={cardLabel(m)}
        >
          <View className="mr-3">
            <IconTile icon="card" tone={m.isDefault ? "primary" : "neutral"} size={40} />
          </View>
          <View className="flex-1">
            <Text className="text-[15px] font-semibold leading-[21px]">{cardLabel(m)}</Text>
            <Text className="text-xs text-textMuted leading-4">Expires {m.expiry}</Text>
          </View>
          {m.isDefault ? <Badge tone="primary" label="Default" /> : null}
        </Pressable>
      ))}

      {/* Row actions stack inside this sheet (iOS shows one modal tree at a time) */}
      <PickerSheet
        visible={!!acting}
        onClose={() => setActing(null)}
        title={acting ? cardLabel(acting) : ""}
        options={[
          ...(acting && !acting.isDefault ? [{ key: "default" as const, label: "Make default" }] : []),
          { key: "remove" as const, label: "Remove card", destructive: true },
        ]}
        onSelect={(action) => {
          if (!acting) return;
          if (action === "default") {
            setDefaultMethod(acting.id);
            toast.success("Default card updated", cardLabel(acting));
          } else if (methods.length === 1) {
            toast.error("Keep one card", "Top-ups need a card on file.");
          } else {
            removeMethod(acting.id);
            toast.show(`${cardLabel(acting)} removed`, "neutral");
          }
          setActing(null);
        }}
      />
    </BottomSheet>
  );
}

/**
 * "Statement" in the header: pick a from / to date, get a PDF of the movements in that
 * window (rendered on the device by lib/report).
 */
function StatementSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { balance, transactions } = useWallet();
  const today = isoDate(new Date());
  const monthStart = isoDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [picking, setPicking] = useState<"from" | "to" | null>(null);
  const [printing, setPrinting] = useState(false);
  const toast = useToast();

  const invalid = from > to;
  const period = `${formatDate(from)} – ${formatDate(to)}`;
  const inRange = transactions.filter((t) => t.date >= from && t.date <= to);

  const report = (): Report => {
    const paidIn = inRange.filter((t) => t.amount > 0).reduce((n, t) => n + t.amount, 0);
    const paidOut = inRange.filter((t) => t.amount < 0).reduce((n, t) => n - t.amount, 0);
    return {
      business: mockBusiness.name,
      title: "Account statement",
      period,
      sections: [
        {
          title: "Summary",
          rows: [
            ["Paid in", money(paidIn)],
            ["Paid out", money(paidOut)],
            ["Closing balance", money(balance)],
          ],
        },
        {
          title: inRange.length > 0 ? "Movements" : "No movements in this period",
          rows: inRange.map(
            (t) =>
              [`${formatDate(t.date)} · ${t.title} · ${t.invoice}`, `${t.amount > 0 ? "+" : "-"}${money(Math.abs(t.amount), true)}`] as [
                string,
                string,
              ]
          ),
        },
      ],
    };
  };

  const print = async () => {
    setPrinting(true);
    try {
      await downloadReportPdf(report());
      onClose();
    } catch {
      toast.error("Couldn't create the PDF", "Try again in a moment.");
    } finally {
      setPrinting(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Account statement"
      subtitle="Choose the dates to include"
      footer={
        <Button onPress={print} disabled={invalid || printing}>
          <Text>{printing ? "Preparing PDF…" : "Download PDF"}</Text>
        </Button>
      }
    >
      <SelectField label="From" value={formatDate(from)} onPress={() => setPicking("from")} />
      <SelectField label="To" value={formatDate(to)} onPress={() => setPicking("to")} className="mt-2" />
      <Text className={`text-xs mt-3 leading-4 ${invalid ? "text-coral" : "text-textMuted"}`}>
        {invalid
          ? "The start date has to come before the end date."
          : `${inRange.length} ${inRange.length === 1 ? "movement" : "movements"} in this range.`}
      </Text>

      {/* The calendar stacks inside this sheet (iOS shows one modal tree at a time) */}
      <DatePickerSheet
        visible={picking !== null}
        onClose={() => setPicking(null)}
        title={picking === "to" ? "Statement to" : "Statement from"}
        value={picking === "to" ? to : from}
        onSelect={(iso) => (picking === "to" ? setTo(iso) : setFrom(iso))}
      />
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

/** The sample's gradient bank card: the balance and the brand mark. */
function BalanceCard({ balance }: { balance: number }) {
  return (
    <LinearGradient
      colors={[colors.peach, colors.coral]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[{ borderRadius: 24, padding: 20, minHeight: 170, justifyContent: "space-between", overflow: "hidden" }, shadows.raised]}
    >
      {/* soft circles, like the print on the sample card */}
      <View style={{ position: "absolute", right: -30, top: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.18)" }} />
      <View style={{ position: "absolute", right: 40, bottom: -60, width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(255,255,255,0.12)" }} />
      <View className="flex-row items-start justify-between">
        <View>
          <Text className="text-xs text-white/80">Wallet balance</Text>
          <Text className="text-[30px] leading-10 font-extrabold text-white mt-0.5">{money(balance, true)}</Text>
        </View>
        <Ionicons name="wallet" size={26} color="rgba(255,255,255,0.9)" />
      </View>
      <View className="flex-row items-end justify-end">
        <Text className="text-lg font-extrabold text-white tracking-[2px] italic">SPARKR</Text>
      </View>
    </LinearGradient>
  );
}
