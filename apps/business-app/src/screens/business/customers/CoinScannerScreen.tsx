import React, { useState } from "react";
import { Alert, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { type Customer } from "@sparkr/shared";
import QrScanner from "../../../components/business/QrScanner";
import { Button, Card, money, Segmented, Text } from "../../../components/business/kit";
import Field from "../../../components/business/Field";
import { useToast } from "../../../components/business/Toast";
import { parseMemberCode } from "../../../lib/memberQr";
import { useCustomers } from "../../../context/CustomersContext";
import type { CustomersScreenProps } from "../../../navigation/businessTypes";

// Cashier flow (Feature 14): scan the member's card QR → enter the bill → add coins at the
// reward rate, or redeem coins toward the bill. Every action is confirmed, then recorded:
// the member's balance, the coin ledger, their coin history and their visits all move.
// Demo: the member QR encodes the customer id (e.g. "c_1"); any other code is unknown.

export default function CoinScannerScreen({ navigation }: CustomersScreenProps<"CoinScanner">) {
  const { customers, coinSettings, recordCoins } = useCustomers();
  const [member, setMember] = useState<Customer | null>(null);
  const [unknown, setUnknown] = useState<string | null>(null);

  // A scanned card holds "sparkr://member/<id>"; a typed code is the id or the email.
  const lookup = (code: string) => {
    const id = parseMemberCode(code);
    const c = customers.find((x) => x.id === id || x.email === id.toLowerCase());
    if (c) setMember(c);
    else setUnknown(code);
  };

  const reset = () => {
    setMember(null);
    setUnknown(null);
  };

  return (
    <QrScanner
      title="Scan member QR"
      subtitle="Add or redeem Sparkr Coins"
      onClose={() => navigation.goBack()}
      onScan={lookup}
      paused={!!member || !!unknown}
      manualPlaceholder="Member code, e.g. c_1"
      result={
        member ? (
          <CoinPanel member={member} rate={coinSettings.rewardRatePct} onConfirm={(kind, coins, bill) => recordCoins(member.id, kind, coins, bill)} onDone={reset} />
        ) : unknown ? (
          <Card className="p-5">
            <View className="flex-row items-center gap-2">
              <Ionicons name="alert-circle" size={22} color={colors.warning} />
              <Text className="font-bold text-lg">Not a Tang Sushie member</Text>
            </View>
            <Text className="text-sm text-textMuted mt-1">
              “{unknown}” isn't a member card. Ask them to join from your page (NFC tap) first.
            </Text>
            <Button className="mt-4" onPress={reset}>
              <Text>Scan again</Text>
            </Button>
          </Card>
        ) : undefined
      }
    />
  );
}

function CoinPanel({
  member,
  rate,
  onConfirm,
  onDone,
}: {
  member: Customer;
  rate: number;
  onConfirm: (kind: "earn" | "redeem", coins: number, bill: number) => void;
  onDone: () => void;
}) {
  const [mode, setMode] = useState<"earn" | "redeem">("earn");
  const [bill, setBill] = useState("");
  const toast = useToast();
  const amount = Number(bill.replace(/[^0-9.]/g, "")) || 0;
  const earned = Math.floor((amount * rate) / 100);
  const redeemable = Math.min(member.coins, Math.floor(amount));

  const confirm = () => {
    Alert.alert(
      mode === "earn" ? `Add ${earned} coins to ${member.name}?` : `Redeem ${redeemable} coins from ${member.name}?`,
      mode === "earn" ? `On a ${money(amount, true)} bill at ${rate}%.` : `Worth ${money(redeemable)} of the ${money(amount, true)} bill. They pay ${money(amount - redeemable, true)}.`,
      [
      { text: "Cancel", style: "cancel" },
      {
        text: mode === "earn" ? "Add coins" : "Redeem",
        onPress: () => {
          onConfirm(mode, mode === "earn" ? earned : redeemable, amount);
          toast.success(mode === "earn" ? `${earned} coins added` : `${redeemable} coins redeemed`, member.name);
          onDone();
        },
      },
    ]);
  };

  return (
    <Card className="p-5">
      <View>
        <Text className="font-bold text-lg">{member.name}</Text>
        <Text className="text-sm text-textMuted">{member.coins} coins available</Text>
      </View>

      <Segmented
        options={[
          ["earn", "Add coins"],
          ["redeem", "Redeem coins"],
        ]}
        value={mode}
        onChange={setMode}
        className="mt-4"
      />

      <Field
        label="Bill amount"
        hint="0.00"
        value={bill}
        onChangeText={setBill}
        keyboardType="decimal-pad"
        className="mt-3"
        prefix={<Text className="text-[15px] text-textMuted">$</Text>}
      />
      <Text className="text-sm text-textMuted mt-2">
        {amount === 0
          ? "Enter the bill total."
          : mode === "earn"
            ? `${rate}% reward rate → ${earned} coins`
            : redeemable < Math.floor(amount)
              ? `Only ${member.coins} coins available · use ${redeemable}, customer pays ${money(amount - redeemable, true)}`
              : `Use ${redeemable} coins · customer pays ${money(amount - redeemable, true)}`}
      </Text>

      <View className="flex-row gap-2 mt-4">
        <Button variant="outline" className="flex-1" onPress={onDone}>
          <Text>Cancel</Text>
        </Button>
        <Button className="flex-1" disabled={amount === 0 || (mode === "earn" ? earned === 0 : redeemable === 0)} onPress={confirm}>
          <Text>{mode === "earn" ? `Add ${earned}` : `Redeem ${redeemable}`}</Text>
        </Button>
      </View>
    </Card>
  );
}
