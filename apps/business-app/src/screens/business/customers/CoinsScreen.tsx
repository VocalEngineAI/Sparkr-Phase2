import React, { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockCoinSettings, type CoinLedgerEntry } from "@sparkr/shared";
import { Button, Card, EmptyState, IconTile, money, Screen, Section, StatGrid, Text, useHeaderButton } from "../../../components/business/kit";
import { Coin } from "../../../components/business/Coin";
import { BottomSheet } from "../../../components/business/BottomSheet";
import { DatePickerSheet, formatDate, isoDate } from "../../../components/business/DateTimeSheets";
import { SelectField } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { downloadReportPdf, type Report } from "../../../lib/report";
import { cn } from "../../../lib/utils";
import { useCustomers } from "../../../context/CustomersContext";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Feature 14, the day-to-day view: coins outstanding with the statement one tap away (the
// cashier scanner is on the hub header and the member card),
// this month's issued and redeemed, and the full ledger grouped by day like the Wallet's
// transactions, with a Statement (pick the dates, get a PDF, as on the Wallet). How the programme works — the
// reward rate, expiry, wallet top-ups — is behind the Settings button in the header
// (CoinSettingsScreen), the way Reservations keeps its settings.

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** "2026-12-05" → "Today" / "Yesterday" / "Dec 5": the ledger's day label, as on the Wallet. */
function dayLabel(iso: string) {
  if (iso === isoOf(new Date())) return "Today";
  if (iso === isoOf(new Date(Date.now() - 86400000))) return "Yesterday";
  const [, m, d] = iso.split("-").map(Number);
  return `${MONTH[m - 1]} ${d}`;
}
const LEDGER_KIND: Record<CoinLedgerEntry["kind"], { icon: "add" | "remove" | "hourglass-outline"; tone: "success" | "neutral" | "warning"; label: string }> = {
  earn: { icon: "add", tone: "success", label: "Earned" },
  redeem: { icon: "remove", tone: "neutral", label: "Redeemed" },
  expire: { icon: "hourglass-outline", tone: "warning", label: "Expired" },
};

export default function CoinsScreen({ navigation }: CustomersScreenProps<"Coins">) {
  const { coinSettings, coinsOutstanding, ledger } = useCustomers();
  const [statementOpen, setStatementOpen] = useState(false);
  useHeaderButton(navigation, { label: "Settings", icon: "settings-outline", onPress: () => navigation.navigate("CoinSettings") });

  // This month's tiles: the sample totals plus whatever the counter has added since launch.
  const since = ledger.filter((l) => l.id.startsWith("cl_new"));
  const issued = mockCoinSettings.issuedThisMonth + since.filter((l) => l.kind === "earn").reduce((n, l) => n + l.coins, 0);
  const redeemed = mockCoinSettings.redeemedThisMonth + since.filter((l) => l.kind === "redeem").reduce((n, l) => n + l.coins, 0);

  // The ledger grouped by day, newest first, like the Wallet's transactions.
  const days = ledger.reduce<{ day: string; items: CoinLedgerEntry[] }[]>((acc, l) => {
    const day = dayLabel(l.date);
    const last = acc[acc.length - 1];
    if (last && last.day === day) last.items.push(l);
    else acc.push({ day, items: [l] });
    return acc;
  }, []);

  return (
    // The balance card floats over the band edge (white, so it reads against the blue).
    <Screen overlap>
      <View className="gap-7">
        <Card>
          <Text className="text-sm text-textMuted">Coins outstanding</Text>
          <Text className="text-3xl font-extrabold mt-1">{coinsOutstanding.toLocaleString("en-US")}</Text>
          <Text className="text-xs text-textMuted mt-1">
            Worth {money(coinsOutstanding)} at {mockBusiness.name} only · {coinSettings.rewardRatePct}% reward rate
          </Text>
          <Button className="mt-4" onPress={() => setStatementOpen(true)}>
            <Ionicons name="document-text-outline" size={18} color={colors.onPrimary} />
            <Text>Download statement</Text>
          </Button>
        </Card>

        <StatGrid
          items={[
            { label: "Issued this month", value: issued.toLocaleString("en-US") },
            { label: "Redeemed this month", value: redeemed.toLocaleString("en-US") },
          ]}
        />
      </View>

      <Section title="Coin ledger">
        {/* Plain ledger like the Wallet's transactions: a small grey day label, then that day's
            movements. The tile says what happened (earned, redeemed, expired) and the amount
            carries the coin instead of a dollar sign. */}
        {ledger.length === 0 ? (
          <EmptyState icon="star-outline" title="No coin movements yet" detail="Scans at the counter show up here." />
        ) : (
          <View className="gap-5">
            {days.map((d) => (
              <View key={d.day}>
                <Text className="text-xs text-textMuted">{d.day}</Text>
                {d.items.map((l) => {
                  const k = LEDGER_KIND[l.kind];
                  const inward = l.kind === "earn";
                  return (
                    <View key={l.id} className="flex-row items-center py-3">
                      <View className="mr-3">
                        <IconTile icon={k.icon} tone={k.tone} size={40} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-[15px] font-semibold leading-[21px]" numberOfLines={1}>
                          {l.customer}
                        </Text>
                        {/* Where the coins came from (or went) and when. */}
                        <Text className="text-xs text-textMuted leading-4" numberOfLines={1}>
                          {l.time}
                          {" · "}
                          {l.kind === "earn"
                            ? `Earned on a ${money(l.bill ?? 0)} bill`
                            : l.kind === "redeem"
                              ? `Redeemed on a ${money(l.bill ?? l.coins)} bill`
                              : "Expired unused"}
                        </Text>
                      </View>
                      <View className="ml-3 flex-row items-center gap-1">
                        <Text className={cn("text-[15px] font-bold", inward ? "text-green" : "text-text")}>
                          {inward ? "+" : "−"}
                          {l.coins}
                        </Text>
                        <Coin size={14} />
                      </View>
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        )}
      </Section>

      <CoinStatementSheet visible={statementOpen} onClose={() => setStatementOpen(false)} />
    </Screen>
  );
}

/**
 * "Statement" on the ledger: pick a from / to date, get a PDF of the coin movements in that
 * window (rendered on the device by lib/report), the same as the Wallet's account statement.
 */
function CoinStatementSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { ledger, coinsOutstanding } = useCustomers();
  const today = isoDate(new Date());
  const monthStart = isoDate(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [from, setFrom] = useState(monthStart);
  const [to, setTo] = useState(today);
  const [picking, setPicking] = useState<"from" | "to" | null>(null);
  const [printing, setPrinting] = useState(false);
  const toast = useToast();

  const invalid = from > to;
  const period = `${formatDate(from)} – ${formatDate(to)}`;
  const inRange = ledger.filter((l) => l.date >= from && l.date <= to);

  const report = (): Report => {
    const earned = inRange.filter((l) => l.kind === "earn").reduce((n, l) => n + l.coins, 0);
    const redeemed = inRange.filter((l) => l.kind === "redeem").reduce((n, l) => n + l.coins, 0);
    const expired = inRange.filter((l) => l.kind === "expire").reduce((n, l) => n + l.coins, 0);
    return {
      business: mockBusiness.name,
      title: "Coin statement",
      period,
      sections: [
        {
          title: "Summary",
          rows: [
            ["Coins earned", `+${earned}`],
            ["Coins redeemed", `−${redeemed} (${money(redeemed)} off bills)`],
            ["Coins expired", `−${expired}`],
            ["Coins outstanding today", coinsOutstanding.toLocaleString("en-US")],
          ],
        },
        {
          title: inRange.length > 0 ? "Movements" : "No movements in this period",
          rows: inRange.map(
            (l) =>
              [
                `${formatDate(l.date)} ${l.time} · ${l.customer} · ${LEDGER_KIND[l.kind].label}${l.bill ? ` on a ${money(l.bill)} bill` : ""}`,
                `${l.kind === "earn" ? "+" : "−"}${l.coins} coins`,
              ] as [string, string]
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
      title="Coin statement"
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
