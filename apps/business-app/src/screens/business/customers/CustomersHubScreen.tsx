import React from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { useCustomers } from "../../../context/CustomersContext";
import { Button, Card, FeatureCard, IconCircle, Screen, Text, tileTone, type IconName } from "../../../components/business/kit";
import type { CustomersScreenProps, CustomersStackParamList } from "../../../navigation/businessTypes";

// Customers: relationships, memberships and loyalty (Features 10–14).
// Segments live with SMS under Marketing, and Member Promotions under Marketing only.
const FEATURES: {
  route: Exclude<keyof CustomersStackParamList, "CustomersHub" | "CustomerDetail" | "CoinScanner">;
  icon: IconName;
  title: string;
  description: string;
}[] = [
  { route: "CustomerDatabase", icon: "people", title: "Customer Data", description: "All members and their coins." },
  { route: "ImportCustomers", icon: "cloud-upload", title: "Import Customers", description: "Upload CSV files and send welcome messages." },
  { route: "MembershipCards", icon: "card", title: "Member Card", description: "Your business-branded membership card." },
  { route: "Coins", icon: "cash", title: "Coins & Rewards", description: "Configure earning rates, redemption and expiry." },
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
      headerRight={
        <Button size="sm" variant="ghost" className="h-9 bg-white active:bg-white/90 mb-1" onPress={() => navigation.navigate("CoinScanner")}>
          <Ionicons name="qr-code-outline" size={16} color={colors.primaryDeep} />
          <Text className="text-primaryDeep">Scan</Text>
        </Button>
      }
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
