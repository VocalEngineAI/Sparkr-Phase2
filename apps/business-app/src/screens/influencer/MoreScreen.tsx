import React, { useState } from "react";
import { Alert, View } from "react-native";
import { Avatar, Badge, Card, Chips, FeatureCard, ListCard, ListRow, notYet, PlatformRow, Screen, Section, Text, tileTone, type IconName } from "@sparkr/ui/components/kit";
import { compactFollowers } from "../../components/influencer/common";
import { useAuth } from "../../context/AuthContext";
import { useInfluencer } from "../../context/InfluencerContext";
import { LANGUAGES, type LanguageKey } from "../../lib/languages";
import type { InfluencerMoreScreenProps, InfluencerMoreStackParamList } from "../../navigation/influencerTypes";

// More: the creator's profile card over the band, then everything about the account —
// wallet and payouts, linked accounts and verification (Feature 20), the creator profile the
// AI ranks with, event promotion, disputes and help.

export default function InfluencerMoreScreen({ navigation }: InfluencerMoreScreenProps<"MoreHub">) {
  const { signOut } = useAuth();
  const { profile } = useInfluencer();
  const verified = profile.accounts.filter((a) => a.status === "verified");
  const reach = verified.reduce((n, a) => n + (a.followers ?? 0), 0);
  const [lang, setLang] = useState<LanguageKey>("en");

  const items: { route: Exclude<keyof InfluencerMoreStackParamList, "MoreHub" | "EventDetail">; icon: IconName; title: string; description: string }[] = [
    { route: "Wallet", icon: "wallet", title: "Wallet & Payouts", description: "Paid and pending earnings, payouts to your bank." },
    {
      route: "LinkedAccounts",
      icon: "share-social",
      title: "Linked Accounts",
      description: "Instagram, TikTok, YouTube and RedNote, with your follower counts.",
    },
    { route: "CreatorProfile", icon: "person", title: "Creator Profile", description: "Your photo, name, title, bio and location." },
    { route: "Events", icon: "ticket", title: "Referrals & Events", description: "Your active and completed codes, and what they brought in." },
    { route: "Disputes", icon: "shield-checkmark", title: "Disputes", description: "When a business doesn't keep to the agreed terms." },
    { route: "Terms", icon: "document-text", title: "Terms & Conditions", description: "How campaigns, payments, reviews and disputes work." },
  ];

  const logout = () =>
    Alert.alert("Log out?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: signOut },
    ]);

  return (
    <Screen
      hub
      title="More"
      subtitle="Your account, payouts and settings"
      hero={
        <Card>
          <View className="flex-row items-center">
            <Avatar name={profile.name} uri={profile.photoUri} size={56} tone="accent" />
            <View className="flex-1 ml-3">
              <Text className="text-lg font-bold">{profile.name}</Text>
              <Text className="text-[13px] text-textMuted">{profile.title}</Text>
            </View>
            <Badge
              label={profile.approval === "approved" ? "Approved" : profile.approval === "pending" ? "In review" : "Not approved"}
              tone={profile.approval === "approved" ? "success" : "warning"}
              icon={profile.approval === "approved" ? "shield-checkmark" : "time"}
            />
          </View>
          <View className="flex-row items-center justify-between mt-4 rounded-2xl bg-muted px-4 py-3">
            <View>
              <Text className="text-lg font-extrabold">{compactFollowers(reach)}</Text>
              <Text className="text-[11px] text-textMuted">Verified reach</Text>
            </View>
            <View>
              <Text className="text-lg font-extrabold">{profile.pastCollabs}</Text>
              <Text className="text-[11px] text-textMuted">Collabs</Text>
            </View>
            <PlatformRow platforms={verified.map((a) => a.platform)} size={16} />
          </View>
        </Card>
      }
    >
      <View>
        {items.map((it, i) => (
          <FeatureCard key={it.route} icon={it.icon} tone={tileTone(i)} title={it.title} description={it.description} onPress={() => navigation.navigate(it.route)} />
        ))}
        <FeatureCard icon="help-buoy" tone={tileTone(items.length)} title="Help & Support" description="FAQs, contact Sparkr and community guidelines." onPress={() => notYet("Help & Support")} last />
      </View>

      <Section title="Language">
        <Chips options={LANGUAGES} value={lang} onChange={setLang} />
      </Section>

      <ListCard>
        <ListRow icon="log-out" title="Switch role / Log out" destructive chevron={false} onPress={logout} last />
      </ListCard>
    </Screen>
  );
}
