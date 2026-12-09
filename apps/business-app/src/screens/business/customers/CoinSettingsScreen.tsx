import React, { useState } from "react";
import { View } from "react-native";
import { Button, InfoBanner, Screen, Section, SwitchRow, Text } from "../../../components/business/kit";
import { PickerSheet, SelectField } from "../../../components/business/Picker";
import { useCustomers } from "../../../context/CustomersContext";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// How the coin programme works (Feature 14), set once and rarely touched: the reward rate the
// counter awards at, how long coins last and whether members get a reminder, and the opt-in
// for customer wallet top-ups (slide 36; packages come later). Opened from the Settings button
// on Coins & Rewards, the same way Reservations opens its settings. Everything saves to the
// Customers store, so the scanner and the ledger follow.

const RATES = [5, 10, 15, 20];

/** How long coins last, from the day they're earned. A year is the proposal's default. */
const EXPIRY: { key: string; months: number; label: string; description: string }[] = [
  { key: "3", months: 3, label: "3 months", description: "Keeps members coming back often; more coins go unused." },
  { key: "6", months: 6, label: "6 months", description: "A middle ground for regulars." },
  { key: "12", months: 12, label: "1 year", description: "Recommended. Long enough for occasional guests." },
  { key: "18", months: 18, label: "18 months", description: "Generous; coins stay on your books longer." },
  { key: "24", months: 24, label: "2 years", description: "Rarely expire; most coins get spent first." },
];
const expiryLabel = (m: number) => EXPIRY.find((e) => e.months === m)?.label ?? `${m} months`;

export default function CoinSettingsScreen(_: CustomersScreenProps<"CoinSettings">) {
  const { coinSettings, updateCoinSettings } = useCustomers();
  const { rewardRatePct: rate, expiryMonths, expiryReminder, topUpsEnabled } = coinSettings;
  const [expiryOpen, setExpiryOpen] = useState(false);

  return (
    <Screen>
      <Section title="Reward rate">
        <View className="flex-row gap-2">
          {RATES.map((r) => (
            <Button
              key={r}
              size="sm"
              variant={rate === r ? "default" : "secondary"}
              className="flex-1"
              onPress={() => updateCoinSettings({ rewardRatePct: r })}
              accessibilityState={{ selected: rate === r }}
            >
              <Text>{r}%</Text>
            </Button>
          ))}
        </View>
        <Text className="text-sm text-textMuted mt-3">
          A $100 purchase earns {rate} coins (${rate}). Coins can pay part of a bill, e.g. $20 in coins + $30 in money on a $50 bill.
        </Text>
      </Section>

      <Section title="Expiry">
        <SelectField label="Coins expire after" value={expiryLabel(expiryMonths)} onPress={() => setExpiryOpen(true)} />
        <Text className="text-xs text-textMuted mt-2 mb-1">Counted from the day each coin is earned.</Text>
        <SwitchRow title="SMS expiry reminder" description="14 days before coins expire" value={expiryReminder} onValueChange={(v) => updateCoinSettings({ expiryReminder: v })} last />
      </Section>

      <Section title="Customer wallet top-ups">
        <SwitchRow
          title="Let members top up a wallet"
          description="Balance can only be spent at Tang Sushie. Payment goes straight to you."
          value={topUpsEnabled}
          onValueChange={(v) => updateCoinSettings({ topUpsEnabled: v })}
          last
        />
      </Section>

      <InfoBanner text="Coins can't be bought with money, used at other businesses, or refunded." />

      <PickerSheet
        visible={expiryOpen}
        onClose={() => setExpiryOpen(false)}
        title="Coins expire after"
        subtitle="Counted from the day each coin is earned. Members are reminded by SMS first."
        options={EXPIRY.map((e) => ({ key: e.key, label: e.label, description: e.description }))}
        value={String(expiryMonths)}
        onSelect={(k) => {
          updateCoinSettings({ expiryMonths: Number(k) });
          setExpiryOpen(false);
        }}
      />
    </Screen>
  );
}
