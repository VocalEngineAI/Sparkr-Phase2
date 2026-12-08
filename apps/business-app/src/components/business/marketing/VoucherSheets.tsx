import React, { useEffect, useState } from "react";
import { Alert, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { GiftCardProduct, Voucher } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { Button, Card, Chips, money, Segmented, Text } from "../kit";
import { cn } from "../../../lib/utils";

// Feature 6 editors. A voucher is paid (customers buy it upfront, e.g. $125 of food for
// $100) or free (claimed, redeemed in store); the business sets the value, validity and
// conditions. Gift cards are fixed amounts customers buy for friends. Both pay out through
// Stripe Connect with Sparkr's 5% default commission.

export const VOUCHER_FEE = 0.05;

const VALIDITY = [
  ["30", "30 days"],
  ["60", "60 days"],
  ["90", "90 days"],
  ["180", "6 months"],
  ["365", "1 year"],
] as const;
type Validity = (typeof VALIDITY)[number][0];

const WHEN = [
  ["any", "Any time"],
  ["weekdays", "Weekdays"],
  ["lunch", "Lunch only"],
  ["dinner", "Dinner only"],
] as const;
type When = (typeof WHEN)[number][0];
const WHEN_TEXT: Record<When, string | null> = { any: null, weekdays: "Weekdays", lunch: "Lunch only", dinner: "Dinner only" };

let nextId = 1;

function validityOf(v: Voucher | undefined): Validity {
  return VALIDITY.find(([, label]) => v?.validity.includes(label))?.[0] ?? "90";
}

export function VoucherEditorSheet({
  visible,
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  visible: boolean;
  /** Editing an existing voucher; omit for a new one. */
  initial?: Voucher;
  onClose: () => void;
  onSave: (voucher: Voucher) => void;
  /** Shown when editing: removes the voucher after a confirmation. */
  onDelete?: (voucher: Voucher) => void;
}) {
  const [kind, setKind] = useState<Voucher["kind"]>("paid");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [value, setValue] = useState("");
  const [validity, setValidity] = useState<Validity>("90");
  const [when, setWhen] = useState<When>("any");
  const [conditions, setConditions] = useState("");
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setTouched(false);
    setKind(initial?.kind ?? "paid");
    setTitle(initial?.title ?? "");
    setPrice(initial?.price ? String(initial.price) : "");
    setValue(initial ? String(initial.value) : "");
    setValidity(validityOf(initial));
    const w = WHEN.find(([k]) => k !== "any" && initial?.conditions?.startsWith(WHEN_TEXT[k]!))?.[0] ?? "any";
    setWhen(w);
    setConditions(
      initial?.conditions
        ? initial.conditions
            .split(" · ")
            .filter((c) => c !== WHEN_TEXT[w])
            .join(" · ")
        : ""
    );
  }, [visible, initial]);

  const priceNum = Number(price.replace(/[^0-9.]/g, ""));
  const valueNum = Number(value.replace(/[^0-9.]/g, ""));
  const titleError = touched && !title.trim() ? "Give the voucher a name." : null;
  const priceError = touched && kind === "paid" && !(priceNum > 0) ? "Enter what customers pay." : null;
  const valueError =
    touched && !(valueNum > 0)
      ? "Enter what it's worth in store."
      : touched && kind === "paid" && valueNum < priceNum
        ? "The value should be at least the price, or nobody will buy it."
        : null;
  const valid = !!title.trim() && valueNum > 0 && (kind === "free" || (priceNum > 0 && valueNum >= priceNum));

  const save = () => {
    setTouched(true);
    if (!valid) return;
    const cond = [WHEN_TEXT[when], conditions.trim() || null].filter(Boolean).join(" · ");
    onSave({
      id: initial?.id ?? `v_new_${nextId++}`,
      title: title.trim(),
      kind,
      price: kind === "paid" ? priceNum : undefined,
      value: valueNum,
      sold: initial?.sold ?? 0,
      redeemed: initial?.redeemed ?? 0,
      revenue: initial?.revenue ?? 0,
      validity: `Valid ${VALIDITY.find((v) => v[0] === validity)![1]} from ${kind === "paid" ? "purchase" : "claim"}`,
      conditions: cond || undefined,
      status: initial?.status ?? "active",
    });
  };

  const confirmDelete = () => {
    if (!initial || !onDelete) return;
    Alert.alert(
      "Delete this voucher?",
      initial.sold > initial.redeemed
        ? `${initial.sold - initial.redeemed} already bought or claimed and not yet redeemed stay valid in store. It just stops being offered in the app.`
        : "It stops being offered in the app. This can't be undone.",
      [
        { text: "Keep", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => onDelete(initial) },
      ]
    );
  };

  const footer = (
    <>
      {initial && onDelete ? (
        <Button variant="ghost" className="mr-auto px-3" onPress={confirmDelete} accessibilityLabel="Delete voucher">
          <Ionicons name="trash-outline" size={18} color={colors.coral} />
          <Text className="text-coral">Delete</Text>
        </Button>
      ) : null}
      <Button variant="ghost" onPress={onClose}>
        <Text>Cancel</Text>
      </Button>
      <Button className="px-6" onPress={save} disabled={touched && !valid}>
        <Text>{initial ? "Save changes" : "Put on sale"}</Text>
      </Button>
    </>
  );

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={initial ? "Edit voucher" : "New voucher"}
      subtitle={initial ? "Changes apply to new purchases only." : "Members buy or claim it in the app and redeem it in store."}
      footer={footer}
    >
      <View className="gap-4 pb-2">
        <Segmented
          options={[
            ["paid", "Paid"],
            ["free", "Free"],
          ]}
          value={kind}
          onChange={setKind}
        />
        <Field label="Name" hint={kind === "paid" ? "e.g. $125 for $100 dinner voucher" : "e.g. Free edamame with any roll"} value={title} onChangeText={setTitle} error={titleError} />
        <View className="flex-row gap-4">
          {kind === "paid" ? (
            <Field
              className="flex-1"
              label="Customer pays"
              hint="100"
              prefix={<Text className="text-textMuted">$</Text>}
              keyboardType="decimal-pad"
              value={price}
              onChangeText={setPrice}
              error={priceError}
            />
          ) : null}
          <Field
            className="flex-1"
            label="Worth in store"
            hint={kind === "paid" ? "125" : "7"}
            prefix={<Text className="text-textMuted">$</Text>}
            keyboardType="decimal-pad"
            value={value}
            onChangeText={setValue}
            error={valueError}
          />
        </View>

        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">VALID FOR</Text>
          <Chips options={VALIDITY} value={validity} onChange={setValidity} />
          <Text className="text-xs text-textMuted mt-2">Counted from {kind === "paid" ? "purchase" : "when the member claims it"}.</Text>
        </View>

        <View>
          <Text className="text-xs font-semibold text-textMuted mb-2">WHEN IT CAN BE USED</Text>
          <Chips options={WHEN} value={when} onChange={setWhen} />
        </View>

        <Field label="Other conditions" hint="e.g. not on Omakase Night, one per table" value={conditions} onChangeText={setConditions} helper="Optional. Shown to the customer before they buy." />

        {kind === "paid" && priceNum > 0 ? (
          <Card tone="tint" className="p-3">
            <View className="flex-row justify-between">
              <Text className="text-sm text-textMuted">You receive per voucher</Text>
              <Text className="text-sm font-bold">{money(priceNum * (1 - VOUCHER_FEE), true)}</Text>
            </View>
            <View className="flex-row justify-between mt-1">
              <Text className="text-sm text-textMuted">Sparkr fee (5%)</Text>
              <Text className="text-sm">{money(priceNum * VOUCHER_FEE, true)}</Text>
            </View>
            {valueNum > priceNum ? (
              <View className="flex-row justify-between mt-1">
                <Text className="text-sm text-textMuted">Customer saves</Text>
                <Text className="text-sm font-bold text-green">{money(valueNum - priceNum)}</Text>
              </View>
            ) : null}
          </Card>
        ) : null}
      </View>
    </BottomSheet>
  );
}

const AMOUNTS = [25, 50, 75, 100, 150, 200, 250, 500];

export function GiftCardSheet({
  visible,
  existing,
  onClose,
  onSave,
}: {
  visible: boolean;
  /** Amounts already on sale, greyed out. */
  existing: number[];
  onClose: () => void;
  onSave: (card: GiftCardProduct) => void;
}) {
  const [amount, setAmount] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  useEffect(() => {
    if (visible) {
      setAmount(null);
      setCustom("");
    }
  }, [visible]);

  const customNum = Number(custom.replace(/[^0-9]/g, ""));
  const chosen = custom ? customNum : amount;
  const taken = chosen !== null && existing.includes(chosen);
  const valid = chosen !== null && chosen >= 5 && !taken;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="New gift card amount"
      subtitle="Customers buy it in the app and send it to a friend."
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-6" disabled={!valid} onPress={() => valid && onSave({ id: `gc_new_${nextId++}`, amount: chosen!, sold: 0, revenue: 0, claimed: 0 })}>
            <Text>Put on sale</Text>
          </Button>
        </>
      }
    >
      <View className="pb-2">
        <View className="flex-row flex-wrap gap-2">
          {AMOUNTS.map((a) => {
            const on = !custom && amount === a;
            const has = existing.includes(a);
            return (
              <Button
                key={a}
                variant={on ? "default" : "secondary"}
                className={cn("w-[22%] h-12", has && "opacity-40")}
                disabled={has}
                onPress={() => {
                  setCustom("");
                  setAmount(a);
                }}
                accessibilityState={{ selected: on, disabled: has }}
              >
                <Text className="font-bold">{money(a)}</Text>
              </Button>
            );
          })}
        </View>
        <Field
          className="mt-4"
          label="Or a custom amount"
          hint="e.g. 120"
          prefix={<Text className="text-textMuted">$</Text>}
          keyboardType="number-pad"
          value={custom}
          onChangeText={setCustom}
          error={taken && custom ? "That amount is already on sale." : custom && customNum < 5 ? "Minimum $5." : null}
        />
        {chosen && valid ? (
          <View className="flex-row items-center gap-2 mt-4">
            <Ionicons name="card-outline" size={16} color={colors.primaryDeep} />
            <Text className="text-sm text-textMuted flex-1">
              You receive {money(chosen * (1 - VOUCHER_FEE), true)} per card after Sparkr's 5% fee. Spendable only in store at Tang Sushie.
            </Text>
          </View>
        ) : null}
      </View>
    </BottomSheet>
  );
}
