import React from "react";
import { View } from "react-native";
import { mockDeals, mockPostReviews, mockSmsCredits } from "@sparkr/shared";
import { Card, FeatureCard, IconCircle, Screen, Text, tileTone, type IconName } from "../../../components/business/kit";
import { useMarketing } from "../../../context/MarketingContext";
import { useMemberPromotions } from "../../../context/MemberPromotionsContext";
import { promoStatus } from "../../../components/business/promotions/common";
import type { MarketingScreenProps, MarketingStackParamList } from "../../../navigation/businessTypes";

// Marketing: everything related to attracting and engaging customers (Features 1–8).
const FEATURES: {
  route: Exclude<keyof MarketingStackParamList, "MarketingHub">;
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
    title: "SMS",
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

  // Three figures, like the Customers and Bookings hubs: what's live, what needs a look, what's left to send.
  const stats = [
    { label: "Live\nnow", value: String(live), icon: "megaphone" as IconName, tone: "primary" as const },
    { label: "Posts\nto review", value: String(mockPostReviews.length), icon: "images" as IconName, tone: "warning" as const },
    { label: "SMS\ncredits", value: mockSmsCredits.sms.toLocaleString("en-US"), icon: "chatbubble" as IconName, tone: "accent" as const },
  ];
  return (
    <Screen
      hub
      title="Marketing"
      subtitle="Attract and engage customers"
      hero={
        <Card>
          <View className="flex-row justify-around">
            {stats.map((s) => (
              <View key={s.label} className="items-center w-[31%]">
                <IconCircle icon={s.icon} tone={s.tone} size={46} />
                <Text className="text-sm font-bold mt-1.5">{s.value}</Text>
                <Text className="text-[11px] leading-[15px] text-textMuted text-center">{s.label}</Text>
              </View>
            ))}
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
