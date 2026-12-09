import React, { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockCoinLedger, mockCoinSettings, mockTopUpPackages } from "@sparkr/shared";
import {
  Button,
  Card,
  InfoBanner,
  ListCard,
  ListRow,
  money,
  Screen,
  Section,
  StatGrid,
  SwitchRow,
  Text,
} from "../../../components/business/kit";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Feature 14: business-only coins (1 coin = $1 here), configurable reward rate, cashier
// QR scan to earn/redeem, part-payment, 1-year expiry with SMS reminder, full ledger.
// Plus the optional customer wallet top-up packages (slide 36), paid straight to the
// business — Sparkr never holds the funds.

const RATES = [5, 10, 15, 20];

export default function CoinsScreen({ navigation }: CustomersScreenProps<"Coins">) {
  const [rate, setRate] = useState(mockCoinSettings.rewardRatePct);
  const [reminder, setReminder] = useState(mockCoinSettings.expiryReminder);
  const [topUps, setTopUps] = useState(true);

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
          {mockBusiness.coinsOutstanding.toLocaleString("en-US")}
        </Text>
        <Text className="text-xs text-textMuted mt-1">
          Worth {money(mockBusiness.coinsOutstanding)} at Tang Sushie only · can't be cashed out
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
        <ListCard>
          <ListRow icon="hourglass-outline" title="Coins expire after 1 year" subtitle="From the day they're earned" chevron={false} />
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
        <ListCard className="mb-3">
          <SwitchRow
            icon="wallet-outline"
            title="Let members top up a wallet"
            description="Balance can only be spent at Tang Sushie. Payment goes straight to you."
            value={topUps}
            onValueChange={setTopUps}
            last
          />
        </ListCard>
        {topUps ? (
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {mockTopUpPackages.map((p) => (
              <Card key={p.id} tone="tint" className="w-[48.5%]">
                <Text className="text-xs text-textMuted">Pay {money(p.pay)}</Text>
                <Text className="text-xl font-extrabold mt-1">Get {money(p.pay + p.bonus)}</Text>
                <Text className="text-xs text-green font-semibold mt-1">+{money(p.bonus)} reward</Text>
              </Card>
            ))}
          </View>
        ) : null}
      </Section>

      <Section id="ledger" title="Coin ledger">
        <ListCard>
          {mockCoinLedger.map((l) => (
            <ListRow
              key={l.id}
              icon={l.kind === "earn" ? "add-circle-outline" : l.kind === "redeem" ? "remove-circle-outline" : "hourglass-outline"}
              iconTone={l.kind === "earn" ? "success" : l.kind === "expire" ? "warning" : "neutral"}
              title={l.customer}
              subtitle={`${l.kind === "earn" ? "Earned" : l.kind === "redeem" ? "Redeemed" : "Expired"}${l.bill ? ` on a ${money(l.bill)} bill` : ""} · ${l.time}`}
              right={
                <Text className={`font-bold ${l.kind === "earn" ? "text-green" : ""}`}>
                  {l.kind === "earn" ? "+" : "−"}
                  {l.coins}
                </Text>
              }
              chevron={false}
              // No hairlines between ledger rows: spacing alone separates them.
              last
            />
          ))}
        </ListCard>
      </Section>

      <InfoBanner text="Coins can't be bought with money, used at other businesses, or refunded." />
    </Screen>
  );
}
