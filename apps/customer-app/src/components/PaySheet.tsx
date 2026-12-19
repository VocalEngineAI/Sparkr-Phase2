import React, { useEffect, useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { colors } from "@sparkr/ui";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Button, CheckCircle, FieldGroup, Icon, money, OptionCard, Text, type IconName } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";

// The checkout every purchase goes through (vouchers, gift cards, wallet top-ups, deposits,
// tickets): the flow's own inputs on top, then the money lines, the payment method and one
// "Pay $X" button. Payment is mocked: the button spins briefly, then `onPay` runs. With a
// backend this is Stripe's payment sheet, paying the business directly (Sparkr never holds the
// money; see Terms). A total of $0 turns the button into `freeLabel`.

/** One money line; `text` shows that instead of the value as money (a count, e.g. "2 tickets"). */
export type PayLine = { label: string; value: number; discount?: boolean; text?: string };
type Method = "wallet_pay" | "card";

const WALLET: { key: Method; label: string; icon: IconName } =
  Platform.OS === "ios" ? { key: "wallet_pay", label: "Apple Pay", icon: "logo-apple" } : { key: "wallet_pay", label: "Google Pay", icon: "logo-google" };
const METHODS: { key: Method; label: string; icon: IconName; detail?: string }[] = [WALLET, { key: "card", label: "Visa •••• 4242", icon: "card-outline", detail: "Expires 08/29" }];

export function MoneyLines({ lines, total, totalLabel = "Total" }: { lines: PayLine[]; total: number; totalLabel?: string }) {
  return (
    <View>
      {lines.map((l) => (
        <View key={l.label} className="flex-row justify-between py-2">
          <Text className="text-sm text-textMuted flex-1 mr-3">{l.label}</Text>
          <Text className={cn("text-sm font-semibold", l.discount && "text-green")}>{l.text ?? (l.discount ? `−${money(l.value, true)}` : money(l.value, true))}</Text>
        </View>
      ))}
      <View className="flex-row justify-between pt-3 mt-1 border-t border-border">
        <Text className="font-bold">{totalLabel}</Text>
        <Text className="font-extrabold text-lg">{money(total, true)}</Text>
      </View>
    </View>
  );
}

export function PaySheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  lines,
  total,
  onPay,
  freeLabel = "Confirm",
  payLabel,
  disabled,
  validate,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children?: React.ReactNode;
  lines: PayLine[];
  total: number;
  /** Runs once "payment" succeeds; the sheet stays mounted, so close it from here. */
  onPay: () => void;
  freeLabel?: string;
  /** Replaces "Pay $X", e.g. "Join & pay $100". */
  payLabel?: string;
  disabled?: boolean;
  /** Checked before paying; return false to stop (show the form's errors from here). */
  validate?: () => boolean;
}) {
  const [method, setMethod] = useState<Method>("wallet_pay");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!visible) setBusy(false);
  }, [visible]);

  const pay = () => {
    if (busy || disabled) return;
    if (validate && !validate()) return;
    if (total <= 0) return onPay();
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      onPay();
    }, 900);
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={busy ? () => {} : onClose}
      title={title}
      subtitle={subtitle}
      footer={
        <Button size="lg" className="flex-1" onPress={pay} disabled={busy || disabled}>
          {busy ? <ActivityIndicator color={colors.white} /> : null}
          <Text className="text-base font-bold">{busy ? "Paying…" : total > 0 ? (payLabel ?? `Pay ${money(total, true)}`) : freeLabel}</Text>
        </Button>
      }
    >
      <View className="gap-6 pb-2">
        {children}
        {lines.length || total > 0 ? <MoneyLines lines={lines} total={total} /> : null}
        {total > 0 ? (
          <FieldGroup label="Pay with">
            <View className="gap-2.5">
              {METHODS.map((m) => (
                <OptionCard key={m.key} selected={method === m.key} pad="px-4 py-3" flat onPress={() => setMethod(m.key)} accessibilityRole="radio" accessibilityState={{ selected: method === m.key }}>
                  <Icon name={m.icon} size={20} color={colors.text} />
                  <View className="flex-1 ml-3">
                    <Text className="text-[15px] font-semibold">{m.label}</Text>
                    {m.detail ? <Text className="text-xs text-textMuted">{m.detail}</Text> : null}
                  </View>
                  <CheckCircle on={method === m.key} />
                </OptionCard>
              ))}
            </View>
          </FieldGroup>
        ) : null}
      </View>
    </BottomSheet>
  );
}

/** − 2 + : a small counter for party sizes and ticket quantities. */
export function Stepper({ value, min = 1, max = 20, onChange, unit }: { value: number; min?: number; max?: number; onChange: (n: number) => void; unit?: [string, string] }) {
  return (
    <View className="flex-row items-center gap-4">
      <Button variant="secondary" size="icon" className="w-11 h-11" onPress={() => onChange(Math.max(min, value - 1))} disabled={value <= min} accessibilityLabel="Fewer">
        <Icon name="remove" size={20} color={colors.primaryDeep} />
      </Button>
      <Text className="text-xl font-extrabold min-w-[28px] text-center">{value}</Text>
      <Button variant="secondary" size="icon" className="w-11 h-11" onPress={() => onChange(Math.min(max, value + 1))} disabled={value >= max} accessibilityLabel="More">
        <Icon name="add" size={20} color={colors.primaryDeep} />
      </Button>
      {unit ? <Text className="text-sm text-textMuted">{value === 1 ? unit[0] : unit[1]}</Text> : null}
    </View>
  );
}
