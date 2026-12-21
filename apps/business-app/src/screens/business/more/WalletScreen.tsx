import React, { useState } from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockWalletTopUps, splitPayout, type PaymentMethod, type WalletDue, type WalletTransaction } from "@sparkr/shared";
import { BankCard } from "../../../components/business/BankCard";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { DatePickerSheet, formatDate, isoDate } from "@sparkr/ui/components/DateTimeSheets";
import { DetailRows, type DetailRow } from "@sparkr/ui/components/DetailRows";
import Field from "@sparkr/ui/components/Field";
import { PickerSheet, SelectField } from "@sparkr/ui/components/Picker";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
import { useToast } from "@sparkr/ui/components/Toast";
import { Badge, Button, Card, EmptyState, Icon, InfoBanner, ListRow, money, notYet, Screen, Section, Text, useHeaderButton } from "@sparkr/ui/components/kit";
import { cardLabel, useWallet } from "../../../context/WalletContext";
import { downloadReportPdf, type Report } from "../../../lib/report";
import type { MoreScreenProps } from "../../../navigation/businessTypes";
import type { HelpItem } from "@sparkr/ui/components/Help";

// Business wallet (slides 10, 47): non-refundable top-ups fund campaigns, add-ons, SMS
// bundles, sponsored placements and AI features, and an approved paid campaign has to be
// paid out of it within 72 hours. The balance card opens the page, then what's due, then
// three tabs: the ledger (flat rows, each opening its automatic invoice), top up, and the
// cards on file. The header's Statement prints the ledger as a PDF.

/** Smallest top-up we take. */
const MIN_TOP_UP = 10;
/** Below this the wallet warns, before campaigns and sends start failing. */
const LOW_BALANCE = 250;

type Tab = "transactions" | "topup" | "cards";
const TABS = [
  ["transactions", "Transactions"],
  ["topup", "Top up"],
  ["cards", "Cards"],
] as const;

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-05" → "Today" / "Yesterday" / "Dec 5" — the ledger's day label. */
function dayLabel(iso: string) {
  if (iso === isoDate(new Date())) return "Today";
  if (iso === isoDate(new Date(Date.now() - 86400000))) return "Yesterday";
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTH[m - 1]} ${d}`;
}

export default function WalletScreen({ navigation }: MoreScreenProps<"Wallet">) {
  const { balance, transactions, dues, methods, topUp, payDue, setDefaultMethod, removeMethod } = useWallet();
  const toast = useToast();

  const [tab, setTab] = useState<Tab>("transactions");
  // Either a preset is picked, or the user types their own amount.
  const [preset, setPreset] = useState<number | null>(mockWalletTopUps[1]);
  const [custom, setCustom] = useState("");
  const [review, setReview] = useState(false);
  const [paying, setPaying] = useState<WalletDue | null>(null);
  const [detail, setDetail] = useState<WalletTransaction | null>(null);
  const [acting, setActing] = useState<PaymentMethod | null>(null);
  const [statementOpen, setStatementOpen] = useState(false);

  useHeaderButton(navigation, { label: "Statement", icon: "document-text-outline", onPress: () => setStatementOpen(true) });

  const typed = Number(custom);
  const amount = preset ?? (custom && Number.isFinite(typed) ? typed : 0);
  const tooSmall = preset === null && !!custom && amount < MIN_TOP_UP;

  const owed = dues.reduce((n, d) => n + d.amount, 0);
  const short = owed > balance;

  // One list, grouped by day: a small grey date, that day's movements under it.
  const days = transactions.reduce<{ date: string; items: WalletTransaction[] }[]>((acc, t) => {
    const day = acc[acc.length - 1];
    if (day && day.date === t.date) day.items.push(t);
    else acc.push({ date: t.date, items: [t] });
    return acc;
  }, []);

  const cardAction = (action: "default" | "remove") => {
    const card = acting;
    setActing(null);
    if (!card) return;
    if (action === "default") {
      setDefaultMethod(card.id);
      toast.success("Default card updated", cardLabel(card));
    } else if (methods.length === 1) {
      toast.error("Keep one card", "Top-ups need a card on file.");
    } else {
      Alert.alert(`Remove ${cardLabel(card)}?`, "It's no longer charged for top-ups. Past receipts keep it.", [
        { text: "Keep", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            removeMethod(card.id);
            toast.info(`${cardLabel(card)} removed`);
          },
        },
      ]);
    }
  };

  return (
    <Screen>
      <BankCard label="Wallet balance" balance={balance} holder={mockBusiness.name} holderDetail={mockBusiness.ownerName} />

      {/* Live state only: the Terms page carries the rules. */}
      {short ? (
        <InfoBanner tone="warning" icon="alert-circle" text={`${money(owed)} is due and your balance is ${money(balance)}. Top up to pay on time.`} />
      ) : balance < LOW_BALANCE ? (
        <InfoBanner tone="warning" icon="battery-half" text={`Your balance is low (${money(balance)}). Campaigns and SMS sends stop when it runs out.`} />
      ) : null}

      {dues.length > 0 ? (
        <Section title="Due now" count={dues.length} help={DUES_HELP}>
          <View className="gap-3">
            {dues.map((due) => (
              <DueCard key={due.id} due={due} canPay={due.amount <= balance} onPay={() => setPaying(due)} />
            ))}
          </View>
        </Section>
      ) : null}

      <View>
        <SlidingTabs options={TABS} value={tab} onChange={setTab} />

        {tab === "transactions" ? (
          transactions.length === 0 ? (
            <EmptyState icon="receipt-outline" title="Nothing yet" detail="Top-ups and charges show up here." />
          ) : (
            <View className="gap-5 mt-4">
              {days.map((day) => (
                <View key={day.date}>
                  <Text className="text-xs text-textMuted">{dayLabel(day.date)}</Text>
                  {day.items.map((t, i) => (
                    <LedgerRow key={t.id} transaction={t} last={i === day.items.length - 1} onPress={() => setDetail(t)} />
                  ))}
                </View>
              ))}
            </View>
          )
        ) : null}

        {tab === "topup" ? (
          <View className="mt-4">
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
              className="mt-2"
            />
            <Button className="mt-5" onPress={() => setReview(true)} disabled={amount < MIN_TOP_UP}>
              <Text>{amount >= MIN_TOP_UP ? `Add ${money(amount)}` : "Add funds"}</Text>
            </Button>
          </View>
        ) : null}

        {tab === "cards" ? (
          <View className="mt-4">
            {methods.length === 0 ? (
              <EmptyState icon="card-outline" title="No card on file" detail="Add a card to top up." />
            ) : (
              methods.map((m, i) => (
                <ListRow
                  key={m.id}
                  icon="card-outline"
                  title={cardLabel(m)}
                  subtitle={`Expires ${m.expiry}`}
                  right={m.isDefault ? <Badge tone="primary" label="Default" /> : undefined}
                  onPress={() => setActing(m)}
                  last={i === methods.length - 1}
                />
              ))
            )}
            <Button variant="secondary" className="mt-4" onPress={() => notYet("Add a card", "Card entry needs the payment provider on the backend.")}>
              <Icon name="add" size={18} color={colors.primaryDeep} />
              <Text>Add a card</Text>
            </Button>
          </View>
        ) : null}
      </View>

      <ReviewTopUpSheet
        visible={review}
        amount={amount}
        methods={methods}
        onClose={() => setReview(false)}
        onPaid={(method) => {
          topUp(amount, method);
          setReview(false);
          setTab("transactions");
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

      {/* One card's menu: make it the default, or take it off. */}
      <PickerSheet
        visible={!!acting}
        onClose={() => setActing(null)}
        title={acting ? cardLabel(acting) : ""}
        options={[
          ...(acting && !acting.isDefault ? [{ key: "default" as const, label: "Make default", icon: "checkmark-circle-outline" as const }] : []),
          { key: "remove" as const, label: "Remove card", icon: "trash-outline" as const, destructive: true },
        ]}
        onSelect={cardAction}
      />

      <StatementSheet visible={statementOpen} onClose={() => setStatementOpen(false)} />
    </Screen>
  );
}

// What the ⓘ next to "Due now" explains: the rules behind these payments (docs/03, docs/08).
const DUES_HELP: HelpItem[] = [
  { title: "Paid within 72 hours", text: "Once you approve an influencer's post, the campaign is paid from your wallet within 72 hours. Reminders keep coming until it is, and repeat offenders can be disabled." },
  { title: "Sparkr's fee comes out of it", text: "The influencer keeps the rest: 10% on campaigns under $100, 15% from $100 to $300, and 20% above that. Barter campaigns are free." },
  { title: "Top up before it's due", text: "If your balance won't cover a payment, the Pay button waits until you top up. Cancelling a campaign is always free — but a paid post can't be unpaid." },
];

/**
 * One movement in the ledger. The ledger is deliberately flat (hairlines, no cards), so the
 * row is a full-width ghost Button rather than a ListRow card; the glyph says only which way
 * the money went (green in, coral out).
 */
function LedgerRow({ transaction: t, last, onPress }: { transaction: WalletTransaction; last: boolean; onPress: () => void }) {
  const incoming = t.amount > 0;
  return (
    <Button
      variant="ghost"
      className={`h-auto flex-row items-center justify-start gap-0 rounded-none px-0 py-3 active:bg-transparent active:opacity-60 ${last ? "" : "border-b border-border"}`}
      onPress={onPress}
      accessibilityLabel={`${t.title}, ${money(Math.abs(t.amount))}. Invoice`}
    >
      <View className="mr-3 w-7 items-center">
        <Icon name={incoming ? "arrow-down-outline" : "arrow-up-outline"} size={22} color={incoming ? colors.green : colors.coral} />
      </View>
      <View className="flex-1">
        <Text className="text-[15px] font-semibold leading-[21px]" numberOfLines={1}>
          {t.title}
        </Text>
        <Text className="text-xs text-textMuted leading-4">{t.time}</Text>
      </View>
      <Text className={`ml-3 text-[15px] font-bold ${incoming ? "text-green" : "text-text"}`}>
        {incoming ? "+" : ""}
        {money(Math.abs(t.amount), true)}
      </Text>
    </Button>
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
      footer={
        <Button onPress={pay} disabled={!method || charging}>
          <Text>{charging ? "Charging card…" : `Pay ${money(amount)}`}</Text>
        </Button>
      }
    >
      <DetailRows rows={[["Adding to wallet", money(amount)]]} />
      <SelectField label="Pay with" value={method ? cardLabel(method) : undefined} placeholder="Choose a card" onPress={() => setPickerOpen(true)} className="mt-3" />

      {/* The card picker stacks inside this sheet (iOS shows one modal tree at a time) */}
      <PickerSheet
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Pay with"
        value={method?.id ?? null}
        options={methods.map((m) => ({ key: m.id, label: `${cardLabel(m)} · exp ${m.expiry}`, icon: "card-outline" as const }))}
        onSelect={setMethodId}
      />
    </BottomSheet>
  );
}

/** Paying an approved campaign out of the balance, with the fee split spelled out. */
function PayDueSheet({ due, balance, onClose, onPaid }: { due: WalletDue | null; balance: number; onClose: () => void; onPaid: (due: WalletDue) => void }) {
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

  const rows: DetailRow[] =
    due && split
      ? [
          [`Paid to ${due.handle}`, money(split.influencer)],
          [`Sparkr fee (${split.pct}%)`, money(split.fee)],
          ["Total from wallet", money(due.amount)],
          ["Balance after", money(balance - due.amount)],
        ]
      : [];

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
      <DetailRows rows={rows} />
    </BottomSheet>
  );
}

/** The automatic invoice behind one movement: what it was, how it split, and a PDF of it. */
function TransactionSheet({ transaction, onClose }: { transaction: WalletTransaction | null; onClose: () => void }) {
  const [printing, setPrinting] = useState(false);
  const toast = useToast();

  const rows: DetailRow[] = transaction
    ? [
        ...(transaction.breakdown ?? []).map((b) => [b.label, money(b.amount)] as DetailRow),
        ...(transaction.method ? ([["Paid with", transaction.method]] as DetailRow[]) : []),
        [transaction.amount > 0 ? "Added to wallet" : "Charged to wallet", money(Math.abs(transaction.amount))],
      ]
    : [];

  const download = async () => {
    if (!transaction) return;
    setPrinting(true);
    try {
      await downloadReportPdf({
        business: mockBusiness.name,
        title: `Invoice ${transaction.invoice}`,
        period: `${formatDate(transaction.date)} · ${transaction.time}`,
        sections: [{ title: transaction.title, rows: rows.map(([k, v]) => [k, v]) }],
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
      subtitle={transaction ? `${transaction.title} · ${formatDate(transaction.date)}, ${transaction.time}` : undefined}
      footer={
        <Button variant="secondary" onPress={download} disabled={printing}>
          <Text>{printing ? "Preparing PDF…" : "Download invoice"}</Text>
        </Button>
      }
    >
      <DetailRows rows={rows} />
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
          rows: inRange.map((t) => [`${formatDate(t.date)} · ${t.title} · ${t.invoice}`, `${t.amount > 0 ? "+" : "-"}${money(Math.abs(t.amount), true)}`]),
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
      footer={
        <Button onPress={print} disabled={invalid || printing}>
          <Text>{printing ? "Preparing PDF…" : "Download PDF"}</Text>
        </Button>
      }
    >
      <SelectField label="From" value={formatDate(from)} onPress={() => setPicking("from")} />
      <SelectField label="To" value={formatDate(to)} onPress={() => setPicking("to")} className="mt-2" />
      {/* Live count (or the one inline error), as every sheet shows. */}
      <Text className={`text-xs mt-3 leading-4 ${invalid ? "text-coral" : "text-textMuted"}`}>
        {invalid ? "The start date has to come before the end date." : `${inRange.length} ${inRange.length === 1 ? "movement" : "movements"} in this range.`}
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
