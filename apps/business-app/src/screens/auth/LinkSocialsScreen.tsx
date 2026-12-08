import React, { useState } from "react";
import { View } from "react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { CreatorAccount, InfluencerPlatform } from "@sparkr/shared";
import type { AuthStackParamList } from "../../navigation/AuthNavigator";
import { useAuth } from "../../context/AuthContext";
import AuthShell from "../../components/auth/AuthShell";
import CongratsModal from "../../components/auth/CongratsModal";
import IconField from "../../components/auth/IconField";
import PrimaryButton from "../../components/auth/PrimaryButton";
import { Badge, CheckCircle, OptionCard, PlatformIcon, platformLabel, Text } from "../../components/business/kit";
import { AccountSheet } from "../../components/influencer/AccountSheet";
import { compactFollowers } from "../../components/influencer/common";

type Props = NativeStackScreenProps<AuthStackParamList, "LinkSocials">;

// Influencer sign-up, last step (Feature 20): link at least one of Instagram, TikTok,
// YouTube or RedNote with the follower count you report, and a creator title for matching.
// Sparkr admin then reviews the profile; linking stands in for each platform's sign-in.

const PLATFORMS: InfluencerPlatform[] = ["instagram", "tiktok", "youtube", "rednote"];

export default function LinkSocialsScreen({ navigation }: Props) {
  const { signInAs } = useAuth();
  const [accounts, setAccounts] = useState<Partial<Record<InfluencerPlatform, CreatorAccount>>>({});
  const [editing, setEditing] = useState<InfluencerPlatform | null>(null);
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const linked = PLATFORMS.filter((p) => accounts[p]);

  const submit = () => {
    if (!linked.length) return setError("Link at least one account to continue.");
    if (!title.trim()) return setError("Add a creator title, e.g. “NYC food creator”.");
    setError(null);
    setDone(true);
  };

  return (
    <>
      <CongratsModal
        visible={done}
        title="You're in!"
        body="Sparkr reviews new creator profiles, usually within a day. Campaigns open up for each platform once it's verified."
        onDone={() => signInAs("influencer")}
      />
      <AuthShell onBack={() => navigation.goBack()} title="Link your socials" subtitle="Add at least one account you post on">
        <View className="gap-2.5">
          {PLATFORMS.map((p) => {
            const a = accounts[p];
            return (
              <OptionCard key={p} selected={!!a} onPress={() => setEditing(p)} pad="px-4 py-3.5" flat className="bg-muted">
                <View className="w-10 h-10 rounded-2xl bg-surface items-center justify-center mr-3">
                  <PlatformIcon platform={p} size={20} />
                </View>
                <View className="flex-1">
                  <Text className="font-semibold text-[15px]">{platformLabel(p)}</Text>
                  <Text className="text-xs text-textMuted">{a ? `${a.handle} · ${compactFollowers(a.followers ?? 0)} followers` : "Tap to link"}</Text>
                </View>
                {a ? <CheckCircle on /> : <Badge label="Link" tone="primary" />}
              </OptionCard>
            );
          })}
        </View>

        <View className="mt-4">
          <IconField value={title} onChangeText={setTitle} placeholder="Creator title" hint="e.g. NYC food creator" autoCapitalize="sentences" />
        </View>
        <Text className="text-xs text-textMuted mt-2 leading-4">
          Your title helps match you with the right places. Follower counts are self-reported; businesses check them before hiring.
        </Text>

        {error ? <Text className="text-sm text-coral text-center mt-4">{error}</Text> : null}
        <PrimaryButton label="Finish sign-up" onPress={submit} className="mt-6" />

        <AccountSheet
          platform={editing}
          account={editing ? accounts[editing] : undefined}
          visible={!!editing}
          onClose={() => setEditing(null)}
          onSave={(handle, followers) => {
            if (editing) setAccounts((x) => ({ ...x, [editing]: { platform: editing, handle, followers, status: "pending" } }));
            setEditing(null);
            setError(null);
          }}
        />
      </AuthShell>
    </>
  );
}
