import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockBusiness, mockCoinSettings, mockSegments } from "@sparkr/shared";
import { Button, Card, FeatureCard, IconCircle, Screen, Text, tileTone, type IconName } from "../../../components/business/kit";
import { promoStatus } from "../../../components/business/promotions/common";
import { useMemberPromotions } from "../../../context/MemberPromotionsContext";
import type { CustomersScreenProps, CustomersStackParamList } from "../../../navigation/businessTypes";

// Customers: relationships, memberships and loyalty (Features 10–14).
const FEATURES: {
  route: Exclude<keyof CustomersStackParamList, "CustomersHub" | "CustomerDetail" | "CoinScanner">;
  icon: IconName;
  title: string;
  description: string;
}[] = [
  { route: "CustomerDatabase", icon: "people", title: "Customer Database", description: "View all members and their information." },
  { route: "Segments", icon: "funnel", title: "Customer Segments", description: "Group members by birthday, check-ins or inactivity, and message them by SMS or picture message." },
  { route: "ImportCustomers", icon: "cloud-upload", title: "Import Customers", description: "Upload CSV files and send welcome messages." },
  { route: "MembershipCards", icon: "card", title: "Memberships & Cards", description: "Manage your business-branded membership card." },
  { route: "MemberPromotions", icon: "pricetags", title: "Member Promotions", description: "Daily, weekly, time-specific, holiday and birthday offers for all members." },
  { route: "Coins", icon: "cash", title: "Coins & Rewards", description: "Configure earning rates, redemption and expiry." },
  { route: "CustomerActivity", icon: "pulse", title: "Customer Activity", description: "Membership activity, coins and redemptions." },
];

export default function CustomersHubScreen({ navigation }: CustomersScreenProps<"CustomersHub">) {
  const optedIn = mockSegments.find((s) => s.id === "seg_7")?.count ?? 0;
  const { promos } = useMemberPromotions();
  const liveOffers = promos.filter((p) => promoStatus(p) === "live").length;

  const stats = [
    { label: "Members", value: mockBusiness.memberCount.toLocaleString("en-US"), icon: "people" as IconName, tone: "primary" as const },
    { label: "SMS opt-in", value: `${Math.round((optedIn / mockBusiness.memberCount) * 100)}%`, icon: "chatbubble" as IconName, tone: "accent" as const },
    { label: "Coins out", value: mockBusiness.coinsOutstanding.toLocaleString("en-US"), icon: "cash" as IconName, tone: "warning" as const },
    { label: "Offers live", value: String(liveOffers), icon: "pricetags" as IconName, tone: "success" as const },
  ];

  return (
    <Screen
      hub
      title="Customers"
      subtitle="Members, memberships and loyalty"
      headerRight={
        <Button size="sm" variant="ghost" className="h-9 bg-white active:bg-white/90 mb-1" onPress={() => navigation.navigate("CoinScanner")}>
          <Ionicons name="qr-code-outline" size={16} color={colors.primaryDeep} />
          <Text className="text-primaryDeep">Scan</Text>
        </Button>
      }
      hero={
        <Card>
          <View className="flex-row items-end justify-between">
            <View>
              <Text className="text-xs text-textMuted">Members</Text>
              <Text className="text-[28px] leading-9 font-extrabold mt-0.5">{mockBusiness.memberCount.toLocaleString("en-US")}</Text>
            </View>
            <Text className="text-sm font-semibold text-green mb-1">+6% this month</Text>
          </View>
          <View className="flex-row justify-between mt-4">
            {stats.map((s) => (
              <View key={s.label} className="items-center w-[23%]">
                <IconCircle icon={s.icon} tone={s.tone} size={46} />
                <Text className="text-sm font-bold mt-1.5">{s.value}</Text>
                <Text className="text-[11px] text-textMuted" numberOfLines={1}>
                  {s.label}
                </Text>
              </View>
            ))}
          </View>
          <Text className="text-xs text-textMuted mt-3">{mockCoinSettings.rewardRatePct}% reward rate on every visit</Text>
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
