import React, { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockCoinSettings, type CoinLedgerEntry } from "@sparkr/shared";
import {
  Button,
  Card,
  IconTile,
  InfoBanner,
  ListCard,
  ListRow,
  money,
  Screen,
  Section,
  Segmented,
  StatGrid,
  SwitchRow,
  Text,
  useHeaderButton,
} from "../../../components/business/kit";
import { Coin } from "../../../components/business/Coin";
import { PickerSheet } from "../../../components/business/Picker";
import { useToast } from "../../../components/business/Toast";
import { downloadCsv, toCsv } from "../../../lib/exportFile";
import { downloadReportPdf } from "../../../lib/report";
import { cn } from "../../../lib/utils";
import { useCustomers } from "../../../context/CustomersContext";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Feature 14: business-only coins (1 coin = $1 here), configurable reward rate, cashier
// QR scan to earn/redeem, part-payment, 1-year expiry with SMS reminder, full ledger.
// Plus the optional customer wallet top-up packages (slide 36), paid straight to the
// business — Sparkr never holds the funds (packages come later). "Statement" in the header
// exports the ledger as a PDF or a spreadsheet.

const RATES = [5, 10, 15, 20];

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
  const { coinSettings, updateCoinSettings, coinsOutstanding, ledger } = useCustomers();
  const toast = useToast();
  const [statementOpen, setStatementOpen] = useState(false);
  useHeaderButton(navigation, { label: "Statement", icon: "document-text-outline", onPress: () => setStatementOpen(true) });

  // The ledger grouped by day, newest first, like the Wallet's transactions.
  const days = ledger.reduce<{ day: string; items: CoinLedgerEntry[] }[]>((acc, l) => {
    const day = dayLabel(l.date);
    const last = acc[acc.length - 1];
    if (last && last.day === day) last.items.push(l);
    else acc.push({ day, items: [l] });
    return acc;
  }, []);

  const exportLedger = async (format: "pdf" | "csv") => {
    if (!ledger.length) return toast.info("Nothing to export", "No coin movements yet.");
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (format === "csv") {
        await downloadCsv(
          `${mockBusiness.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_coin_ledger_${today}.csv`,
          toCsv(["Date", "Time", "Member", "Movement", "Coins", "Bill"], ledger.map((l) => [l.date, l.time, l.customer, LEDGER_KIND[l.kind].label, `${l.kind === "earn" ? "+" : "-"}${l.coins}`, l.bill ? String(l.bill) : ""])),
          "Coin ledger"
        );
      } else {
        await downloadReportPdf({
          business: mockBusiness.name,
          title: "Coin ledger",
          period: `${ledger.length} ${ledger.length === 1 ? "movement" : "movements"} · ${coinsOutstanding.toLocaleString("en-US")} coins outstanding`,
          sections: days.map((d) => ({
            title: d.day,
            rows: d.items.map((l) => [`${l.customer} · ${LEDGER_KIND[l.kind].label}${l.bill ? ` on a ${money(l.bill)} bill` : ""}`, `${l.kind === "earn" ? "+" : "−"}${l.coins} coins`] as [string, string]),
          })),
        });
      }
    } catch {
      toast.error("Couldn't export", "Try again in a moment.");
    }
  };
  const { rewardRatePct: rate, expiryMonths, expiryReminder: reminder, topUpsEnabled: topUps } = coinSettings;
  const setRate = (rewardRatePct: number) => updateCoinSettings({ rewardRatePct });
  const setReminder = (expiryReminder: boolean) => updateCoinSettings({ expiryReminder });
  const setTopUps = (topUpsEnabled: boolean) => updateCoinSettings({ topUpsEnabled });

  return (
    // The balance card floats over the band edge (white, so it reads against the blue), the
    // two tiles follow, then the jump links.
    <Screen
      overlap
      jumpLinks={[{ key: "rate", label: "Reward rate", icon: "star-outline" }, { key: "expiry", label: "Expiry", icon: "hourglass-outline" }, { key: "topups", label: "Top-ups", icon: "wallet-outline" }, { key: "ledger", label: "Ledger", icon: "list-outline" }]}
    >
      <View className="gap-7">
      <Card>
        <Text className="text-sm text-textMuted">Coins outstanding</Text>
        <Text className="text-3xl font-extrabold mt-1">
          {coinsOutstanding.toLocaleString("en-US")}
        </Text>
        <Text className="text-xs text-textMuted mt-1">
          Worth {money(coinsOutstanding)} at Tang Sushie only · can't be cashed out
        </Text>
        <Button className="mt-4" onPress={() => navigation.navigate("CoinScanner")}>
          <Ionicons name="qr-code-outline" size={18} color={colors.onPrimary} />
          <Text>Scan customer QR</Text>
        </Button>
      </Card>

      <StatGrid
        items={[
          { label: "Issued this month", value: mockCoinSettings.issuedThisMonth.toLocaleString("en-US") },
          { label: "Redeemed this month", value: mockCoinSettings.redeemedThisMonth.toLocaleString("en-US") },
        ]}
      />
      </View>

      <Section id="rate" title="Reward rate">
        <View>
          <View className="flex-row gap-2">
            {RATES.map((r) => (
              <Button
                key={r}
                size="sm"
                variant={rate === r ? "default" : "secondary"}
                className="flex-1"
                onPress={() => setRate(r)}
                accessibilityState={{ selected: rate === r }}
              >
                <Text>{r}%</Text>
              </Button>
            ))}
          </View>
          <Text className="text-sm text-textMuted mt-3">
            A $100 purchase earns {rate} coins (${rate}). Coins can pay part of a bill, e.g. $20 in coins + $30 in money on a $50 bill.
          </Text>
        </View>
      </Section>

      <Section id="expiry" title="Expiry">
        {/* How long coins last, from the day they're earned (a year is the proposal's default). */}
        <Segmented
          options={[
            ["6", "6 months"],
            ["12", "1 year"],
            ["18", "18 months"],
            ["24", "2 years"],
          ]}
          value={String(expiryMonths)}
          onChange={(m) => updateCoinSettings({ expiryMonths: Number(m) })}
          className="mb-3"
        />
        <ListCard>
          <ListRow icon="hourglass-outline" title={`Coins expire after ${expiryMonths === 12 ? "1 year" : expiryMonths === 24 ? "2 years" : `${expiryMonths} months`}`} subtitle="From the day they're earned" chevron={false} />
          <SwitchRow
            icon="chatbubble-outline"
            title="SMS expiry reminder"
            description="14 days before coins expire"
            value={reminder}
            onValueChange={setReminder}
            last
          />
        </ListCard>
      </Section>

      <Section id="topups" title="Customer wallet top-ups">
        <SwitchRow
          title="Let members top up a wallet"
          description="Balance can only be spent at Tang Sushie. Payment goes straight to you."
          value={topUps}
          onValueChange={setTopUps}
          last
        />
      </Section>

      <Section id="ledger" title="Coin ledger">
        {/* Plain ledger like the Wallet's transactions: a small grey day label, then that day's
            movements. The tile says what happened (earned, redeemed, expired) and the amount
            carries the coin instead of a dollar sign. */}
        {ledger.length === 0 ? (
          <Text className="text-sm text-textMuted">No coin movements yet. Scans at the counter show up here.</Text>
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
                        <Text className="text-xs text-textMuted leading-4">{l.time}</Text>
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

      <PickerSheet
        visible={statementOpen}
        onClose={() => setStatementOpen(false)}
        title="Coin statement"
        subtitle={`${ledger.length} ${ledger.length === 1 ? "movement" : "movements"} in the ledger.`}
        options={[
          { key: "pdf", label: "PDF statement", description: "Ready to print, email or keep on file.", icon: "document-text-outline", tone: "accent" },
          { key: "csv", label: "Spreadsheet (CSV)", description: "Opens in Excel, Numbers or Google Sheets.", icon: "grid-outline" },
        ]}
        onSelect={(k) => {
          setStatementOpen(false);
          // Let the sheet close before the system share sheet opens.
          setTimeout(() => exportLedger(k as "pdf" | "csv"), 250);
        }}
      />

      <InfoBanner text="Coins can't be bought with money, used at other businesses, or refunded." />
    </Screen>
  );
}
