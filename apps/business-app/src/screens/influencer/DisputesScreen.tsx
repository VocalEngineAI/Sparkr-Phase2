import React from "react";
import { View } from "react-native";
import { Badge, Card, EmptyState, IconTile, InfoBanner, Screen, Section, Text, type Tone } from "../../components/business/kit";
import { useInfluencer } from "../../context/InfluencerContext";
import type { InfluencerMoreScreenProps } from "../../navigation/influencerTypes";

// Disputes (Feature 22): raised from a campaign when the business doesn't keep to the agreed
// terms (offer not given, payment not received…). Sparkr reviews both sides; the outcome
// shows here. Sparkr doesn't guarantee payments.

const STATUS: Record<"open" | "under_review" | "resolved", { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "warning" },
  under_review: { label: "Sparkr reviewing", tone: "accent" },
  resolved: { label: "Resolved", tone: "success" },
};

export default function DisputesScreen({ navigation }: InfluencerMoreScreenProps<"Disputes">) {
  const { disputes } = useInfluencer();
  const open = disputes.filter((d) => d.status !== "resolved");
  const closed = disputes.filter((d) => d.status === "resolved");

  const list = (items: typeof disputes) => (
    <View className="gap-3">
      {items.map((d) => {
        const s = STATUS[d.status];
        return (
          <Card key={d.id}>
            <View className="flex-row items-start">
              <IconTile icon={d.status === "resolved" ? "checkmark-done" : "alert-circle-outline"} tone={d.status === "resolved" ? "success" : "warning"} size={42} />
              <View className="flex-1 ml-3">
                <View className="flex-row items-center justify-between gap-2">
                  <Text className="font-semibold flex-1" numberOfLines={1}>
                    {d.reason}
                  </Text>
                  <Badge label={s.label} tone={s.tone} />
                </View>
                <Text className="text-xs text-textMuted mt-0.5">
                  {d.campaignTitle} · {d.business} · opened {d.opened}
                </Text>
                <Text className="text-[13px] mt-2 leading-[18px]">{d.detail}</Text>
                {d.resolution ? (
                  <View className="mt-3 rounded-2xl bg-greenTint p-3">
                    <Text className="text-[13px] leading-[18px]">{d.resolution}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </Card>
        );
      })}
    </View>
  );

  return (
    <Screen>
      <InfoBanner icon="shield-checkmark-outline" text="If a business doesn't keep to what was agreed, open a dispute from that campaign (“Raise a dispute” at the bottom). Sparkr reviews both sides within 2 business days." />

      <Section title="Open" count={open.length}>
        {open.length ? list(open) : <Text className="text-sm text-textMuted">No open disputes.</Text>}
      </Section>

      {closed.length ? (
        <Section title="Resolved" count={closed.length}>
          {list(closed)}
        </Section>
      ) : null}

      {!disputes.length ? <EmptyState icon="shield-checkmark-outline" title="No disputes" detail="Hopefully it stays that way!" /> : null}
    </Screen>
  );
}
