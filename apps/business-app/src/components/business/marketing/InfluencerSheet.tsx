import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { InfluencerPlatform } from "@sparkr/shared";
import { BottomSheet } from "@sparkr/ui/components/BottomSheet";
import { Avatar, Badge, Button, compact, PlatformIcon, platformLabel, Text } from "@sparkr/ui/components/kit";

// An influencer's profile as the business sees it (slide 41): avatar, handle, where they
// are, their accounts with follower counts, past Sparkr collaborations, and one action:
// "Hire" for an applicant, "Invite" from the directory. Follower counts are self-reported
// by the platform API; Sparkr doesn't verify them.

export type InfluencerSummary = {
  handle: string;
  name: string;
  location: string;
  category?: string;
  pastCollabs: number;
  accounts: { platform: InfluencerPlatform; followers: number }[];
  /** Applicants only. */
  partySize?: number;
  campaignTitle?: string;
};

export function InfluencerSheet({
  influencer,
  onClose,
  action,
  onAction,
  onDecline,
}: {
  influencer: InfluencerSummary | null;
  onClose: () => void;
  action: "hire" | "invite";
  onAction: () => void;
  /** Applicants only: the decline button. */
  onDecline?: () => void;
}) {
  const i = influencer;
  const total = i?.accounts.reduce((n, a) => n + a.followers, 0) ?? 0;
  return (
    <BottomSheet
      visible={!!i}
      onClose={onClose}
      header={<View className="h-2" />}
      footer={
        i ? (
          <>
            {onDecline ? (
              <Button variant="ghost" onPress={onDecline}>
                <Text>Decline</Text>
              </Button>
            ) : (
              <Button variant="ghost" onPress={onClose}>
                <Text>Close</Text>
              </Button>
            )}
            <Button className="px-6" onPress={onAction}>
              <Ionicons name={action === "hire" ? "checkmark" : "paper-plane-outline"} size={16} color={colors.onPrimary} />
              <Text>{action === "hire" ? "Hire" : "Invite to a campaign"}</Text>
            </Button>
          </>
        ) : undefined
      }
    >
      {i ? (
        <View className="pb-2">
          <View className="items-center">
            <Avatar name={i.name} size={72} ring />
            <Text className="text-xl font-bold mt-3">{i.handle}</Text>
            <Text className="text-sm text-textMuted mt-0.5">
              {i.name} · {i.location}
            </Text>
            <View className="flex-row gap-2 mt-3">
              <Badge label={`${compact(total)} followers`} icon="people-outline" tone="primary" />
              <Badge
                label={i.pastCollabs ? `${i.pastCollabs} Sparkr collab${i.pastCollabs === 1 ? "" : "s"}` : "New to Sparkr"}
                icon={i.pastCollabs ? "ribbon-outline" : "sparkles-outline"}
                tone={i.pastCollabs ? "success" : "neutral"}
              />
              {i.category ? <Badge label={i.category} /> : null}
            </View>
          </View>

          <Text className="text-xs font-semibold text-textMuted mt-6 mb-1">ACCOUNTS</Text>
          <View>
            {i.accounts.map((a, idx) => (
              <View key={a.platform} className={`flex-row items-center py-3 ${idx < i.accounts.length - 1 ? "border-b border-border" : ""}`}>
                <PlatformIcon platform={a.platform} size={20} />
                <Text className="flex-1 ml-3 font-semibold">{platformLabel(a.platform)}</Text>
                <Text className="text-sm text-textMuted">{compact(a.followers)} followers</Text>
              </View>
            ))}
          </View>

          {i.campaignTitle ? (
            <>
              <Text className="text-xs font-semibold text-textMuted mt-5 mb-1">APPLICATION</Text>
              <View className="flex-row items-center py-3">
                <Ionicons name="megaphone-outline" size={18} color={colors.primaryDeep} />
                <Text className="flex-1 ml-3 text-sm">{i.campaignTitle}</Text>
                {i.partySize ? <Text className="text-sm text-textMuted">party of {i.partySize}</Text> : null}
              </View>
            </>
          ) : null}

          <Text className="text-xs text-textMuted mt-4">
            Follower counts come from each platform and aren't verified by Sparkr. Only verified influencers can apply or be invited.
          </Text>
        </View>
      ) : (
        <View />
      )}
    </BottomSheet>
  );
}
