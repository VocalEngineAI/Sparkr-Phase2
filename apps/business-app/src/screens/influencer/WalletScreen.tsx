import React, { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockCreatorWallet, type CreatorPayout } from "@sparkr/shared";
import { Badge, Button, Card, Chips, EmptyState, IconTile, InfoBanner, ListCard, money, Screen, Section, StatGrid, Text, type IconName, type Tone } from "../../components/business/kit";
import { useToast } from "../../components/business/Toast";
import { CashOutSheet } from "../../components/influencer/sheets";
import { useInfluencer } from "../../context/InfluencerContext";
import { cn } from "../../lib/utils";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Wallet (Feature 22): available balance with cash-out to the connected Stripe account,
// what's on the way (approved posts are paid from the business's Sparkr wallet within 72
// hours, minus Sparkr's fee), and every payout. Event commissions land here too.

const KIND: Record<CreatorPayout["kind"], { icon: IconName; tone: Tone }> = {
  campaign: { icon: "megaphone", tone: "primary" },
  event: { icon: "ticket", tone: "accent" },
  withdrawal: { icon: "arrow-up", tone: "neutral" },
};
const STATUS: Record<CreatorPayout["status"], { label: string; tone: Tone }> = {
  paid: { label: "Paid", tone: "success" },
  processing: { label: "Processing", tone: "accent" },
  pending: { label: "Pending", tone: "neutral" },
};

export default function InfluencerWalletScreen(_: InfluencerMoreScreenProps<"Wallet">) {
  const toast = useToast();
  const { balance, pending, payouts, cashOut } = useInfluencer();
  const [filter, setFilter] = useState<"all" | "campaign" | "event" | "withdrawal">("all");
  const [cashing, setCashing] = useState(false);
  const shown = payouts.filter((p) => filter === "all" || p.kind === filter);
  const earned = payouts.filter((p) => p.kind !== "withdrawal" && p.status === "paid").reduce((n, p) => n + p.net, 0);
  const fees = payouts.filter((p) => p.kind === "campaign" && p.status === "paid").reduce((n, p) => n + p.fee, 0);

  return (
    <Screen
      hero={
        <Card>
          <Text className="text-xs text-textMuted">Available to cash out</Text>
          <Text className="text-[32px] leading-10 font-extrabold mt-0.5">{money(balance, true)}</Text>
          <View className="flex-row items-center gap-1.5 mt-1">
            <Ionicons name="time-outline" size={13} color={colors.peach} />
            <Text className="text-xs text-textMuted">
              <Text className="text-xs font-bold text-peach">{money(pending, true)}</Text> on the way from approved posts
            </Text>
          </View>
          <View className="flex-row gap-2 mt-4">
            <Button className="flex-1" onPress={() => setCashing(true)} disabled={balance < 10}>
              <Ionicons name="arrow-up-circle-outline" size={17} color={colors.onPrimary} />
              <Text>Cash out</Text>
            </Button>
          </View>
          <Text className="text-[11px] text-textMuted mt-2 text-center">{mockCreatorWallet.payoutMethod}</Text>
        </Card>
      }
    >
      <StatGrid
        items={[
          { label: "Earned (paid)", value: money(earned), tone: "success", hint: "Campaigns and events" },
          { label: "Lifetime", value: money(mockCreatorWallet.lifetime), hint: "Since you joined" },
        ]}
      />

      <Section title="Activity">
        <Chips
          options={[
            ["all", "All"],
            ["campaign", "Campaigns"],
            ["event", "Events"],
            ["withdrawal", "Cash-outs"],
          ]}
          value={filter}
          onChange={setFilter}
        />
        {shown.length ? (
          <ListCard className="mt-2">
            {shown.map((p, i) => {
              const k = KIND[p.kind];
              const s = STATUS[p.status];
              const out = p.kind === "withdrawal";
              return (
                <View key={p.id} className={cn("flex-row items-center py-3.5", i < shown.length - 1 && "border-b border-border")}>
                  <View className="mr-3">
                    <IconTile icon={k.icon} tone={k.tone} size={42} />
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold" numberOfLines={1}>
                      {p.title}
                    </Text>
                    <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
                      {out ? p.date : `${p.business} · ${p.date}${p.fee ? ` · ${money(p.fee, true)} fee` : ""}`}
                    </Text>
                  </View>
                  <View className="items-end ml-2 gap-1">
                    <Text className={cn("font-bold", out ? "text-text" : "text-green")}>
                      {out ? "−" : "+"}
                      {money(p.net, true)}
                    </Text>
                    <Badge label={s.label} tone={s.tone} />
                  </View>
                </View>
              );
            })}
          </ListCard>
        ) : (
          <EmptyState icon="wallet-outline" title="Nothing here yet" />
        )}
      </Section>

      <InfoBanner
        text={`Paid campaigns are paid from the business's Sparkr wallet within 72 hours of your post being approved. Sparkr's fee (10–20% by campaign size${fees ? `, ${money(fees, true)} so far` : ""}) comes off first. Barter campaigns have no fee and no cash payment.`}
      />

      <CashOutSheet
        visible={cashing}
        available={balance}
        method={mockCreatorWallet.payoutMethod}
        onClose={() => setCashing(false)}
        onConfirm={(amount) => {
          cashOut(amount);
          setCashing(false);
          toast.success(`${money(amount, true)} on its way`, "Arrives in 1–2 business days.");
        }}
      />
    </Screen>
  );
}
