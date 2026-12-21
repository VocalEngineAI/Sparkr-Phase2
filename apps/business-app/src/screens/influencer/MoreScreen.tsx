import React from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import { Avatar, Badge, Button, FeatureCard, Icon, ListRow, notYet, PlatformRow, Screen, Section, Text, type IconName } from "@sparkr/ui/components/kit";
import { compactFollowers } from "../../components/influencer/common";
import { useAuth } from "../../context/AuthContext";
import { useInfluencer } from "../../context/InfluencerContext";
import type { InfluencerMoreScreenProps, InfluencerMoreStackParamList } from "../../navigation/influencerTypes";

// More, laid out like the customer app's Me: the creator's profile row pinned at the top (the
// way into Creator Profile), a small row of figures, then everything about the account —
// wallet and payouts, linked accounts and verification (Feature 20), event promotion,
// disputes, terms and help.

export default function InfluencerMoreScreen({ navigation }: InfluencerMoreScreenProps<"MoreHub">) {
  const { signOut } = useAuth();
  const { profile } = useInfluencer();
  const verified = profile.accounts.filter((a) => a.status === "verified");
  const reach = verified.reduce((n, a) => n + (a.followers ?? 0), 0);

  const items: { route: Exclude<keyof InfluencerMoreStackParamList, "MoreHub" | "EventDetail" | "CreatorProfile">; icon: IconName; title: string; description: string }[] = [
    { route: "Wallet", icon: "wallet-outline", title: "Wallet & Payouts", description: "Paid and pending earnings, payouts to your bank." },
    { route: "LinkedAccounts", icon: "share-social-outline", title: "Linked Accounts", description: "Instagram, TikTok, YouTube and RedNote, with your follower counts." },
    { route: "Events", icon: "ticket-outline", title: "Referrals & Events", description: "Your active and completed codes, and what they brought in." },
    { route: "Disputes", icon: "shield-checkmark-outline", title: "Disputes", description: "When a business doesn't keep to the agreed terms." },
    { route: "Terms", icon: "document-text-outline", title: "Terms & Conditions", description: "How campaigns, payments, reviews and disputes work." },
  ];

  const logout = () =>
    Alert.alert("Log out?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: signOut },
    ]);

  // The profile as the page's pinned header, in place of a "More" title; the whole row opens
  // the creator profile.
  const header = (
    <Button
      variant="ghost"
      className="h-auto px-0 py-1 flex-row items-center justify-start gap-3 active:bg-transparent active:opacity-80"
      onPress={() => navigation.navigate("CreatorProfile")}
      accessibilityLabel={`${profile.name}, creator profile`}
    >
      <Avatar name={profile.name} uri={profile.photoUri} size={48} solid />
      <View className="flex-1">
        <Text className="text-xl font-bold" numberOfLines={1}>
          {profile.name}
        </Text>
        <Text className="text-[13px] text-textMuted" numberOfLines={1}>
          {profile.handle} · {profile.title}
        </Text>
      </View>
      <Icon name="chevron-forward" size={20} color={colors.textMuted} />
    </Button>
  );

  return (
    <Screen hub sticky overlap={false} bandContent={header}>
      {/* The creator's figures, flat: verified reach, collabs, on-time rate, and the platforms that count. */}
      <View className="flex-row items-center">
        {[
          { value: compactFollowers(reach), label: "Verified reach" },
          { value: String(profile.pastCollabs), label: "Collabs" },
          { value: `${profile.onTimePct}%`, label: "On time" },
        ].map((s) => (
          <View key={s.label} className="flex-1">
            <Text className="text-[22px] leading-7 font-extrabold">{s.value}</Text>
            <Text className="text-[11px] text-textMuted" numberOfLines={1}>
              {s.label}
            </Text>
          </View>
        ))}
        <View className="items-end gap-2">
          <Badge
            label={profile.approval === "approved" ? "Approved" : profile.approval === "pending" ? "In review" : "Not approved"}
            tone={profile.approval === "approved" ? "success" : "warning"}
          />
          <PlatformRow platforms={verified.map((a) => a.platform)} size={16} />
        </View>
      </View>

      <Section title="Account">
        {items.map((it) => (
          <FeatureCard key={it.route} icon={it.icon} title={it.title} description={it.description} onPress={() => navigation.navigate(it.route)} />
        ))}
        <FeatureCard icon="help-buoy-outline" title="Help & Support" description="FAQs, contact Sparkr and community guidelines." onPress={() => notYet("Help & Support")} last />
      </Section>

      <ListRow icon="log-out-outline" title="Switch role / Log out" destructive chevron={false} onPress={logout} last />
    </Screen>
  );
}
