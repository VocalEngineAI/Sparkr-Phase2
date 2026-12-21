import React, { useState } from "react";
import { View } from "react-native";
import { Badge, EmptyState, OptionCard, Screen, Text, type Tone } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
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
  const [tab, setTab] = useState<"open" | "resolved">("open");
  const shown = tab === "open" ? open : closed;

  const openCampaign = (campaignId: string) => navigation.navigate("Campaigns", { screen: "CampaignDetail", params: { campaignId }, initial: false });

  return (
    // Open / Resolved switches the whole page, so the tabs are pinned above the scroll.
    <Screen
      sticky
      bandContent={
        <SlidingTabs
          bleed
          options={[
            ["open", `Open (${open.length})`],
            ["resolved", `Resolved (${closed.length})`],
          ]}
          value={tab}
          onChange={setTab}
        />
      }
    >
      {shown.length ? (
        <View className="gap-3">
          {shown.map((d) => {
            const s = STATUS[d.status];
            return (
              <OptionCard key={d.id} column pad="p-4" onPress={() => openCampaign(d.campaignId)}>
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
              </OptionCard>
            );
          })}
        </View>
      ) : (
        <EmptyState icon={tab === "open" ? "checkmark-done-outline" : "shield-checkmark-outline"} title={tab === "open" ? "No open disputes" : "No resolved disputes"} />
      )}
    </Screen>
  );
}
