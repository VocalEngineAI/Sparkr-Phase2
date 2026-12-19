import React from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { EmptyState, Icon, ListRow, money, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { DetailRows } from "../../components/DetailRows";
import { Photo } from "../../components/Photo";
import { QrBlock } from "../../components/QrBlock";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY } from "../../lib/places";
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
    <Screen flat>
      {/* The offer as the big heading on the left; the business's round logo on the right with
          its name under it; no card around them. The QR follows (greyed, with Used / Expired
          under it, once the voucher is spent). */}
      <View className="flex-row items-center mt-1">
        <Text className="flex-1 mr-4 text-[24px] font-extrabold leading-[30px]">{v.title}</Text>
        <View className="items-center" style={{ width: 84 }}>
          <Photo uri={place.logo} icon={CATEGORY[place.category].icon} style={{ width: 52, height: 52, borderRadius: 26 }} />
          <Text className="text-[11px] font-semibold text-primaryDeep text-center mt-1.5" numberOfLines={2}>
            {place.name}
          </Text>
        </View>
      </View>

      <QrBlock value={v.code} label="Show at the counter" caption={active ? undefined : v.status === "redeemed" ? "Used" : "Expired"} used={!active} />

      <Section title="Details">
        <DetailRows rows={rows} />
        <View className="mt-2">
          <ListRow tile={<Icon name="storefront-outline" size={22} color={colors.text} />} title={place.name} subtitle={place.address} onPress={() => nav.navigate("Place", { placeId: place.id })} last />
        </View>
      </Section>
    </Screen>
  );
}
