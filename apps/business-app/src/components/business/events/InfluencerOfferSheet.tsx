import React, { useEffect, useState } from "react";
import { View } from "react-native";
import type { BusinessEvent } from "@sparkr/shared";
import { BottomSheet } from "../BottomSheet";
import Field from "../Field";
import { Button, money, Text } from "../kit";
import { SPARKR_TICKET_FEE } from "./common";

// Open a published event to influencers (slide 50): the business sets the commission it pays
// on each ticket sold through an influencer's code or link, and sees what that leaves per
// ticket once Sparkr's 10% and the commission come out. Influencers who join get their own
// code; the range and payout timing are still to be finalised with the client.

type Errors = Partial<Record<"commission", string>>;

export function InfluencerOfferSheet({
  visible,
  onClose,
  event,
  onSave,
}: {
  visible: boolean;
  onClose: () => void;
  event: BusinessEvent;
  onSave: (commissionPerTicket: number) => void;
}) {
  const price = event.ticketPrice;
  const fee = price * SPARKR_TICKET_FEE;
  const yoursBefore = price - fee;
  const already = typeof event.influencerCommission === "number";
  const suggestions = Array.from(new Set([0.05, 0.1, 0.15].map((r) => Math.max(1, Math.round(price * r)))));

  const [commission, setCommission] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  useEffect(() => {
    if (!visible) return;
    // Reset to the event's current offer (or the middle suggestion) each time the sheet opens.
    setCommission(already ? String(event.influencerCommission) : String(suggestions[1] ?? suggestions[0]));
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, event.id]);

  const num = Number(commission.replace(/[^0-9.]/g, ""));
  const valid = num > 0 && num < yoursBefore;

  const save = () => {
    const e: Errors = {};
    if (!(num > 0)) e.commission = "How much does an influencer earn per ticket?";
    else if (num >= yoursBefore) e.commission = `That's more than the ${money(yoursBefore, true)} you keep per ticket`;
    setErrors(e);
    if (Object.keys(e).length) return;
    onSave(num);
    onClose();
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={already ? "Influencer commission" : "Open to influencers"}
      subtitle="Influencers share a unique code or link and earn this on every ticket it sells."
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button className="px-5" onPress={save}>
            <Text>{already ? "Save" : "Open to influencers"}</Text>
          </Button>
        </>
      }
    >
      <View className="gap-4 pb-2">
        <Field
          label="Commission per ticket"
          hint="0.00"
          prefix={<Text className="text-textMuted">USD $</Text>}
          keyboardType="decimal-pad"
          value={commission}
          onChangeText={setCommission}
          error={errors.commission}
        />
        <View className="flex-row flex-wrap gap-2 -mt-1">
          {suggestions.map((s) => (
            <Button key={s} size="sm" variant={num === s ? "default" : "secondary"} onPress={() => setCommission(String(s))}>
              <Text>{`${money(s)} · ${Math.round((s / price) * 100)}%`}</Text>
            </Button>
          ))}
        </View>

        {/* Per-ticket split, flat: price → Sparkr → influencer → yours. */}
        <View>
          <Row label="Ticket price" value={money(price, true)} />
          <Row label="Sparkr fee (10%)" value={`– ${money(fee, true)}`} muted />
          <Row label="Influencer commission" value={valid ? `– ${money(num, true)}` : "–"} muted />
          <Row label="You keep on a referred ticket" value={valid ? money(yoursBefore - num, true) : money(yoursBefore, true)} strong last />
        </View>
        <Text className="text-xs text-textMuted">
          Tickets sold without a code still leave you {money(yoursBefore, true)}. Commission is paid from your share after the event.
        </Text>
      </View>
    </BottomSheet>
  );
}

function Row({ label, value, muted, strong, last }: { label: string; value: string; muted?: boolean; strong?: boolean; last?: boolean }) {
  return (
    <View className={`flex-row items-center justify-between py-2.5 ${last ? "" : "border-b border-border"}`}>
      <Text className={strong ? "text-sm font-bold" : "text-sm text-textMuted"}>{label}</Text>
      <Text className={strong ? "text-base font-extrabold text-green" : muted ? "text-sm text-textMuted" : "text-sm font-semibold"}>{value}</Text>
    </View>
  );
}
