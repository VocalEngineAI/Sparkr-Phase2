import React from "react";
import { View } from "react-native";
import { useCustomers } from "../../../context/CustomersContext";
import { Card, FeatureCard, IconCircle, Screen, Text, tileTone, type IconName } from "../../../components/business/kit";
import type { CustomersScreenProps, CustomersStackParamList } from "../../../navigation/businessTypes";

// Customers: relationships, memberships and loyalty (Features 10–14).
// Member Promotions lives under Marketing only.
const FEATURES: {
  route: Exclude<keyof CustomersStackParamList, "CustomersHub" | "CustomerDetail" | "CoinSettings" | "SegmentDetail">;
  icon: IconName;
  title: string;
  description: string;
}[] = [
  { route: "CustomerDatabase", icon: "people", title: "Customer Data", description: "All members and their coins." },
  { route: "Segments", icon: "pie-chart", title: "Segments", description: "Group members for messaging and offers." },
  { route: "ImportCustomers", icon: "cloud-upload", title: "Import Customers", description: "Upload CSV files and send welcome messages." },
  { route: "MembershipCards", icon: "card", title: "Member Card", description: "Your business-branded membership card." },
  { route: "Coins", icon: "cash", title: "Coins & Rewards", description: "Configure earning rates, redemption and expiry." },
  { route: "CoinScanner", icon: "qr-code", title: "Coin Scanner", description: "Scan a member's card to add or redeem coins." },
];

export default function CustomersHubScreen({ navigation }: CustomersScreenProps<"CustomersHub">) {
  const { customers, memberCount, coinsOutstanding } = useCustomers();
  const optInPct = customers.length ? Math.round((customers.filter((c) => c.smsOptIn).length / customers.length) * 100) : 0;

  const stats = [
    { label: "Members", value: memberCount.toLocaleString("en-US"), icon: "people" as IconName, tone: "primary" as const },
    { label: "SMS opt-in", value: `${optInPct}%`, icon: "chatbubble" as IconName, tone: "accent" as const },
    { label: "Coins out", value: coinsOutstanding.toLocaleString("en-US"), icon: "cash" as IconName, tone: "warning" as const },
  ];

  return (
    <Screen
      hub
      title="Customers"
      subtitle="Members, memberships and loyalty"
      hero={
        <Card>
          <View className="flex-row justify-around">
            {stats.map((s) => (
              <View key={s.label} className="items-center w-[31%]">
                <IconCircle icon={s.icon} tone={s.tone} size={46} />
                <Text className="text-sm font-bold mt-1.5">{s.value}</Text>
                <Text className="text-[11px] text-textMuted" numberOfLines={1}>
                  {s.label}
                </Text>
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
