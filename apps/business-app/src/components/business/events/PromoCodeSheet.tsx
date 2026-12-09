import React, { useEffect, useState } from "react";
import { View } from "react-native";
import type { BusinessEvent, PromoCode } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { DatePickerSheet, formatDate, isoDate } from "../DateTimeSheets";
import { Button, money, Segmented, Text } from "../kit";
import { SelectField } from "../Picker";

// A promo code for one event (slide 49): a code customers type at checkout, a percentage or
// a fixed amount off, how many times it can be used and the last day it works. The sheet
// shows what a ticket costs with the code so the discount is a decision, not a guess. Pass
// `code` to edit one; a code that has been used keeps its spelling and can't drop its limit
// below the uses so far.

export type PromoCodeDraft = Omit<PromoCode, "id" | "uses" | "eventId">;

type Errors = Partial<Record<"code" | "amount" | "limit", string>>;

export function PromoCodeSheet({
  visible,
  onClose,
  event,
  code: existing,
  taken,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  event: BusinessEvent;
  /** Edit this code instead of adding one. */
  code?: PromoCode;
  /** Codes this event already has (other than the one being edited), so two can't clash. */
  taken: string[];
  onSave: (draft: PromoCodeDraft) => void;
}) {
  const [code, setCode] = useState("");
  const [type, setType] = useState<PromoCode["discountType"]>("percent");
  const [amount, setAmount] = useState("");
  const [limit, setLimit] = useState("");
  const [expires, setExpires] = useState(event.date);
  const [dateOpen, setDateOpen] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const used = existing?.uses ?? 0;

  useEffect(() => {
    if (!visible) return;
    setCode(existing?.code ?? "");
    setType(existing?.discountType ?? "percent");
    setAmount(existing ? String(existing.amount) : "");
    setLimit(existing ? String(existing.limit) : "");
    setExpires(existing?.expires ?? event.date);
    setErrors({});
  }, [visible, existing, event.date]);

  const amountNum = Number(amount.replace(/[^0-9.]/g, ""));
  const limitNum = Number(limit.replace(/[^0-9]/g, ""));
  const off = type === "percent" ? (event.ticketPrice * amountNum) / 100 : amountNum;
  const withCode = Math.max(0, event.ticketPrice - off);

  const save = () => {
    const e: Errors = {};
    const clean = code.trim().toUpperCase();
    if (clean.length < 3) e.code = "At least 3 letters or numbers";
    else if (!/^[A-Z0-9]+$/.test(clean)) e.code = "Letters and numbers only, no spaces";
    else if (taken.map((t) => t.toUpperCase()).includes(clean)) e.code = "This event already has that code";
    if (!(amountNum > 0)) e.amount = type === "percent" ? "How much off, in percent?" : "How much off, in dollars?";
    else if (type === "percent" && amountNum > 100) e.amount = "Can't take more than 100% off";
    else if (type === "fixed" && amountNum >= event.ticketPrice) e.amount = `That's the whole ${money(event.ticketPrice)} ticket`;
    if (!(limitNum > 0)) e.limit = "How many times can it be used?";
    else if (limitNum < used) e.limit = `It has already been used ${used} times`;
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave({ code: clean, discountType: type, amount: amountNum, limit: limitNum, expires, active: existing?.active ?? true });
    onClose();
  };

  return (
    <>
      <BottomSheet
        visible={visible}
        onClose={onClose}
        title={existing ? "Edit promo code" : "New promo code"}
        subtitle="Customers enter it at checkout in the Sparkr app."
        footer={
          <>
            <Button variant="ghost" onPress={onClose}>
              <Text>Cancel</Text>
            </Button>
            <Button className="px-5" onPress={save}>
              <Text>{existing ? "Save" : "Add code"}</Text>
            </Button>
          </>
        }
      >
        <View className="gap-4 pb-2">
          <Field
            label="Code"
            hint="e.g. EARLYBIRD"
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            autoCapitalize="characters"
            autoCorrect={false}
            error={errors.code}
            editable={used === 0}
            helper={used > 0 ? "The code has been used, so its spelling can't change." : undefined}
          />

          <Segmented
            options={[
              ["percent", "Percent off"],
              ["fixed", "Amount off"],
            ]}
            value={type}
            onChange={(t) => {
              setType(t);
              setAmount("");
              setErrors((x) => ({ ...x, amount: undefined }));
            }}
          />
          <Field
            label={type === "percent" ? "Discount" : "Amount off"}
            hint={type === "percent" ? "e.g. 15" : "e.g. 10"}
            prefix={type === "fixed" ? <Text className="text-textMuted">USD $</Text> : undefined}
            trailing={type === "percent" ? <Text className="text-textMuted">%</Text> : undefined}
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
            error={errors.amount}
            helper={amountNum > 0 && !errors.amount ? `A ${money(event.ticketPrice)} ticket becomes ${money(withCode, true)} with this code.` : undefined}
          />
          <Field
            label="Use limit"
            hint="e.g. 20"
            keyboardType="number-pad"
            value={limit}
            onChangeText={setLimit}
            error={errors.limit}
            helper={used > 0 ? `Used ${used} times so far. The code stops working at the limit.` : "The code stops working once it has been used this many times."}
          />
          <SelectField label="Expires" value={formatDate(expires)} onPress={() => setDateOpen(true)} />
        </View>
      </BottomSheet>

      <DatePickerSheet
        visible={dateOpen}
        onClose={() => setDateOpen(false)}
        title="Code expires"
        value={expires}
        minDate={isoDate(new Date())}
        maxDate={event.date}
        onSelect={setExpires}
      />
    </>
  );
}
