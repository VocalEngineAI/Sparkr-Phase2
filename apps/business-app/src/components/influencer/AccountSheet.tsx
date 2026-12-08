import React, { useEffect, useState } from "react";
import { View } from "react-native";
import type { CreatorAccount, InfluencerPlatform } from "@sparkr/shared";
import { BottomSheet } from "../business/BottomSheet";
import Field from "../business/Field";
import { Button, InfoBanner, PlatformIcon, platformLabel, Text } from "../business/kit";

// Link or edit one social account (Feature 20): handle and the follower count the influencer
// reports themselves. Used by Linked Accounts and the influencer sign-up step. Linking
// stands in for the platform's sign-in; Sparkr then verifies the account.

export function AccountSheet({
  platform,
  account,
  visible,
  onClose,
  onSave,
}: {
  platform: InfluencerPlatform | null;
  account?: CreatorAccount;
  visible: boolean;
  onClose: () => void;
  onSave: (handle: string, followers: number) => void;
}) {
  const [handle, setHandle] = useState("");
  const [followers, setFollowers] = useState("");
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!visible) return;
    setHandle(account?.handle ?? "");
    setFollowers(account?.followers ? String(account.followers) : "");
    setTouched(false);
  }, [visible, account]);

  const n = Number(followers.replace(/[^0-9]/g, ""));
  const handleError = !handle.trim() ? "Enter your handle." : null;
  const followersError = !n ? "Enter your follower count." : null;
  const name = platform ? platformLabel(platform) : "";
  const linked = account && account.status !== "not_linked";

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      header={
        platform ? (
          <View className="flex-row items-center gap-3">
            <View className="w-11 h-11 rounded-2xl bg-muted items-center justify-center">
              <PlatformIcon platform={platform} size={22} />
            </View>
            <View className="flex-1">
              <Text className="text-lg font-bold">{linked ? `Edit ${name}` : `Link ${name}`}</Text>
              <Text className="text-[13px] text-textMuted">Shown to businesses on your applications</Text>
            </View>
          </View>
        ) : undefined
      }
      footer={
        <>
          <Button variant="ghost" onPress={onClose}>
            <Text>Cancel</Text>
          </Button>
          <Button
            className="px-6"
            disabled={touched && (!!handleError || !!followersError)}
            onPress={() => {
              setTouched(true);
              if (!handleError && !followersError) onSave(handle.trim().startsWith("@") ? handle.trim() : `@${handle.trim()}`, n);
            }}
          >
            <Text>{linked ? "Save" : "Link account"}</Text>
          </Button>
        </>
      }
    >
      <View className="gap-4 pb-2">
        <Field label={`${name} handle`} hint="@yourname" value={handle} onChangeText={setHandle} autoCapitalize="none" autoCorrect={false} error={touched ? handleError : null} />
        <Field
          label="Followers"
          hint="e.g. 12500"
          value={followers}
          onChangeText={setFollowers}
          keyboardType="number-pad"
          error={touched ? followersError : null}
          helper="As shown on your profile today. Businesses check it themselves."
        />
        <InfoBanner text={`Sparkr reviews new accounts before campaigns on ${name || "a platform"} appear for you, usually within a day.`} />
      </View>
    </BottomSheet>
  );
}
