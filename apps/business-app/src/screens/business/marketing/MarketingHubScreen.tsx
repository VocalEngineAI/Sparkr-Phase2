import React from "react";
import { View } from "react-native";
import {
  mockBusinessPosts,
  mockDeals,
  mockGoogleReviews,
  mockPostReviews,
  mockSmsCredits,
  mockSocialPosts,
  mockVouchers,
} from "@sparkr/shared";
import { Card, FeatureCard, Screen, Text, tileTone, type IconName } from "../../../components/business/kit";
import { useMarketing } from "../../../context/MarketingContext";
import type { MarketingScreenProps, MarketingStackParamList } from "../../../navigation/businessTypes";

// Marketing: everything related to attracting and engaging customers (Features 1–8).
const FEATURES: {
  route: Exclude<keyof MarketingStackParamList, "MarketingHub" | "NewCampaign">;
  icon: IconName;
  title: string;
  description: string;
  meta?: string;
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
    meta: `${mockGoogleReviews.length} new reviews`,
  },
  {
    route: "Social",
    icon: "share-social",
    title: "Social Media",
    description: "Instagram, Facebook, TikTok, YouTube and RedNote management.",
    meta: `${mockSocialPosts.filter((p) => p.status === "scheduled").length} scheduled`,
  },
  {
    route: "Messaging",
    icon: "chatbubbles",
    title: "SMS & Picture Messages",
    description: "SMS campaigns, AI messaging, MMS and automated triggers.",
    meta: `${mockSmsCredits.sms} SMS credits left`,
  },
  {
    route: "Vouchers",
    icon: "gift",
    title: "Vouchers & Gift Cards",
    description: "Create, sell and monitor vouchers and gift cards.",
    meta: `${mockVouchers.filter((v) => v.status === "active").length} on sale`,
  },
  {
    route: "Deals",
    icon: "pricetag",
    title: "Happy Hours & Deals",
    description: "Create, schedule and manage promotions.",
    meta: `${mockDeals.filter((d) => d.status === "live").length} live now`,
  },
  {
    route: "Posts",
    icon: "images",
    title: "Business Posts",
    description: "Publish photos and videos to the customer discovery feed.",
    meta: mockBusinessPosts.some((p) => p.sponsoredDaysLeft) ? "1 sponsored" : undefined,
  },
];

export default function MarketingHubScreen({ navigation }: MarketingScreenProps<"MarketingHub">) {
  const { campaigns } = useMarketing();
  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;
  const live = activeCampaigns + mockDeals.filter((d) => d.status === "live").length;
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
            <Text className="text-xs text-textMuted mt-0.5">campaigns and deals live across your channels</Text>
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
            meta={f.route === "Campaigns" ? `${activeCampaigns} active · ${mockPostReviews.length} posts to review` : f.meta}
            onPress={() => navigation.navigate(f.route)}
            last={i === FEATURES.length - 1}
          />
        ))}
      </View>
    </Screen>
  );
}
