import React from "react";
import { View } from "react-native";
import { mockDeals, mockPostReviews } from "@sparkr/shared";
import { Card, FeatureCard, Screen, Text, tileTone, type IconName } from "../../../components/business/kit";
import { useMarketing } from "../../../context/MarketingContext";
import { useMemberPromotions } from "../../../context/MemberPromotionsContext";
import { promoStatus } from "../../../components/business/promotions/common";
import type { MarketingScreenProps, MarketingStackParamList } from "../../../navigation/businessTypes";

// Marketing: everything related to attracting and engaging customers (Features 1–8).
const FEATURES: {
  route: Exclude<keyof MarketingStackParamList, "MarketingHub" | "NewCampaign">;
  icon: IconName;
  title: string;
  description: string;
}[] = [
  {
    route: "Campaigns",
    icon: "megaphone",
    title: "Influencer Campaigns",
    description: "Create campaigns, review applications, hire influencers and track posts.",
  },
  {
    route: "Analytics",
    icon: "stats-chart",
    title: "Analytics & ROI",
    description: "Influencer performance, redemptions, deal revenue and reports.",
  },
  {
    route: "Google",
    icon: "logo-google",
    title: "Google Management",
    description: "Google reviews, AI replies, business posts and reputation insights.",
  },
  {
    route: "Social",
    icon: "share-social",
    title: "Social Media",
    description: "Instagram, Facebook, TikTok, YouTube and RedNote management.",
  },
  {
    route: "Messaging",
    icon: "chatbubbles",
    title: "SMS & Segments",
    description: "Message everyone or chosen segments by SMS or picture message, with AI copy.",
  },
  {
    route: "Vouchers",
    icon: "gift",
    title: "Vouchers & Gift Cards",
    description: "Create, sell and monitor vouchers and gift cards.",
  },
  {
    route: "Deals",
    icon: "pricetag",
    title: "Happy Hours & Deals",
    description: "Create, schedule and manage promotions.",
  },
  {
    route: "MemberPromotions",
    icon: "ribbon",
    title: "Member Promotions",
    description: "Daily, weekly, holiday and birthday offers every member sees on their card.",
  },
  {
    route: "Posts",
    icon: "images",
    title: "Business Posts",
    description: "Publish photos and videos to the customer discovery feed.",
  },
];

export default function MarketingHubScreen({ navigation }: MarketingScreenProps<"MarketingHub">) {
  const { campaigns } = useMarketing();
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;
  const { promos } = useMemberPromotions();
  const live =
    activeCampaigns + mockDeals.filter((d) => d.status === "live").length + promos.filter((p) => promoStatus(p) === "live").length;
  return (
    <Screen
      hub
      title="Marketing"
      subtitle="Attract and engage customers"
      hero={
        <Card className="flex-row items-center">
          <View className="flex-1">
            <Text className="text-xs text-textMuted">Running right now</Text>
            <Text className="text-[28px] leading-9 font-extrabold mt-0.5">{live}</Text>
            <Text className="text-xs text-textMuted mt-0.5">campaigns, deals and member offers live</Text>
          </View>
          <View className="items-end">
            <Text className="text-lg font-extrabold text-coral">{mockPostReviews.length}</Text>
            <Text className="text-[11px] text-textMuted">posts to review</Text>
          </View>
        </Card>
      }
    >
      <View>
        {FEATURES.map((f, i) => (
          <FeatureCard
            key={f.route}
            icon={f.icon}
            tone={tileTone(i)}
            title={f.title}
            description={f.description}
            onPress={() => navigation.navigate(f.route)}
            last={i === FEATURES.length - 1}
          />
        ))}
      </View>
    </Screen>
  );
}
