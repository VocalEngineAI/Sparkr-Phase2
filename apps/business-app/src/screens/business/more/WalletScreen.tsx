import React, { useState } from "react";
import { Alert, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, shadows } from "@sparkr/ui";
import { mockBusiness, mockInvoices, mockWalletSpend, mockWalletTopUps, mockWalletTransactions, type WalletTransaction } from "@sparkr/shared";
import {
  Button,
  Card,
  ListCard,
  ListRow,
  money,
  notYet,
  ProgressBar,
  Screen,
  Section,
  Segmented,
  Text,
  type IconName,
  type Tone,
} from "../../../components/business/kit";

// Business wallet (slides 10, 47): non-refundable top-ups fund campaigns, add-ons, SMS
// bundles, sponsored placements and AI features. Every top-up and charge is invoiced.
// Laid out like the sample's Wallet: a peach-to-coral balance card in the band, then
// top-up, spending, transactions and invoices.

const KIND: Record<WalletTransaction["kind"], { icon: IconName; tone: Tone }> = {
  topup: { icon: "add", tone: "success" },
  campaign: { icon: "megaphone", tone: "primary" },
  sms: { icon: "chatbubbles", tone: "accent" },
  ai: { icon: "sparkles", tone: "primary" },
  addon: { icon: "extension-puzzle", tone: "accent" },
  sponsored: { icon: "rocket", tone: "warning" },
};

export default function WalletScreen() {
  const [amount, setAmount] = useState(mockWalletTopUps[1]);
  const [filter, setFilter] = useState<"all" | "topups" | "spend">("all");

  const spendTotal = mockWalletSpend.reduce((n, s) => n + s.amount, 0);
  const topSpend = Math.max(...mockWalletSpend.map((s) => s.amount));
  const tx = mockWalletTransactions.filter((t) => (filter === "all" ? true : filter === "topups" ? t.amount > 0 : t.amount < 0));

  const topUp = () =>
    Alert.alert("Top up wallet", `Add ${money(amount)} to your Sparkr wallet? Top-ups are non-refundable.`, [
      { text: "Cancel", style: "cancel" },
      { text: `Pay ${money(amount)}`, onPress: () => notYet("Payment", "Card payment connects with the backend.") },
    ]);

  return (
    <Screen hero={<BalanceCard spent={spendTotal} />}>
      <Card>
        <Text className="font-bold text-base">Top up</Text>
        <View className="flex-row gap-2 mt-3">
          {mockWalletTopUps.map((a) => (
            <Button
              key={a}
              size="sm"
              variant={amount === a ? "default" : "secondary"}
              className="flex-1 px-1"
              onPress={() => setAmount(a)}
              accessibilityState={{ selected: amount === a }}
            >
              <Text>{money(a)}</Text>
            </Button>
          ))}
        </View>
        <Button className="mt-4" onPress={topUp}>
          <Text>Add {money(amount)}</Text>
        </Button>
        <Text className="text-xs text-textMuted mt-3 leading-4">
          Top-ups are non-refundable. Your balance pays for campaigns, add-ons, SMS bundles and AI features.
        </Text>
      </Card>

      <Section title="Spending" subtitle="This month">
        <Card>
          <View className="gap-3.5">
            {mockWalletSpend.map((s, i) => (
              <View key={s.label}>
                <View className="flex-row justify-between">
                  <Text className="text-sm">{s.label}</Text>
                  <Text className="text-sm font-semibold text-coral">-{money(s.amount)}</Text>
                </View>
                <ProgressBar pct={(s.amount / topSpend) * 100} tone={(["primary", "accent", "warning", "success"] as Tone[])[i % 4]} className="mt-1.5" />
              </View>
            ))}
          </View>
        </Card>
      </Section>

      <Section title="Transactions">
        <Segmented
          options={[
            ["all", "All"],
            ["topups", "Top-ups"],
            ["spend", "Spend"],
          ]}
          value={filter}
          onChange={setFilter}
          className="mb-4"
        />
        <ListCard>
          {tx.map((t, i) => (
            <ListRow
              key={t.id}
              icon={KIND[t.kind].icon}
              iconTone={KIND[t.kind].tone}
              title={t.title}
              subtitle={t.date}
              right={
                <Text className={`font-bold ${t.amount > 0 ? "text-green" : "text-coral"}`}>
                  {t.amount > 0 ? "+" : ""}
                  {money(t.amount, true)}
                </Text>
              }
              chevron={false}
              last={i === tx.length - 1}
            />
          ))}
        </ListCard>
      </Section>

      <Section title="Invoices">
        <ListCard>
          {mockInvoices.map((inv, i) => (
            <ListRow
              key={inv.id}
              icon="document-text"
              iconTone="neutral"
              title={inv.number}
              subtitle={`${inv.date} · ${inv.description}`}
              right={<Text className="font-semibold">{money(inv.amount, true)}</Text>}
              onPress={() => notYet(inv.number, "Opens the PDF invoice.")}
              last={i === mockInvoices.length - 1}
            />
          ))}
        </ListCard>
        <Text className="text-xs text-textMuted mt-2">Every top-up, spend and charge is invoiced automatically.</Text>
      </Section>
    </Screen>
  );
}

/** The sample's gradient bank card: balance, a card number line and the brand mark. */
function BalanceCard({ spent }: { spent: number }) {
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
          <Text className="text-[30px] leading-10 font-extrabold text-white mt-0.5">{money(mockBusiness.walletBalance, true)}</Text>
        </View>
        <Ionicons name="wallet" size={26} color="rgba(255,255,255,0.9)" />
      </View>
      <View className="flex-row items-end justify-between">
        <View>
          <Text className="text-xs text-white/80">Spent this month</Text>
          <Text className="text-base font-bold text-white">{money(spent)}</Text>
        </View>
        <Text className="text-lg font-extrabold text-white tracking-[2px] italic">SPARKR</Text>
      </View>
    </LinearGradient>
  );
}
