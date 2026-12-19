import React from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { Badge, Card, EmptyState, Icon, ListRow, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { QrBlock } from "../../components/QrBlock";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation, useParams } from "../../navigation/types";

// A voucher the customer owns (Feature 6): its QR for the counter, what it's worth, what was
// paid, until when and on what conditions. Staff mark it redeemed when they scan it.

export default function VoucherScreen() {
  const nav = useAppNavigation();
  const { voucherId } = useParams<"Voucher">();
  const { ownedVouchers, placeOf } = useCustomer();
  const v = ownedVouchers.find((x) => x.id === voucherId);
  if (!v) return <EmptyState icon="pricetags-outline" title="Voucher not found" />;
  const place = placeOf(v.placeId);
  const active = v.status === "active";
  const rows: [string, string][] = [
    ["Worth", money(v.value)],
    ["Paid", v.paid ? money(v.paid) : "Free"],
    ["Bought", v.bought],
    ["Valid until", v.validUntil],
    ...(v.conditions ? ([["Conditions", v.conditions]] as [string, string][]) : []),
  ];
  return (
    <Screen flat overlap={false} hero={<QrBlock value={v.code} label="Show at the counter" caption={active ? place.name : v.status === "redeemed" ? "Used" : "Expired"} used={!active} />}>
      <Card>
        <View className="flex-row items-start justify-between">
          <Text className="text-lg font-extrabold flex-1 mr-2">{v.title}</Text>
          <Badge label={active ? "Active" : v.status === "redeemed" ? "Used" : "Expired"} tone={active ? "success" : "neutral"} />
        </View>
        <Text className="text-[13px] text-textMuted mt-1">{place.name}</Text>
      </Card>
      <Section title="Details">
        {rows.map(([k, val], i) => (
          <View key={k} className={cn("flex-row justify-between py-3", i < rows.length - 1 && "border-b border-border")}>
            <Text className="text-sm text-textMuted mr-4">{k}</Text>
            <Text className="text-sm font-semibold flex-1 text-right">{val}</Text>
          </View>
        ))}
        <View className="mt-3">
          <ListRow tile={<Icon name="storefront-outline" size={22} color={colors.text} />} title={place.name} subtitle={place.address} onPress={() => nav.navigate("Place", { placeId: place.id })} last />
        </View>
      </Section>
    </Screen>
  );
}
