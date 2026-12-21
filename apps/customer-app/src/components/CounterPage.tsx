import React from "react";
import { View } from "react-native";
import type { Place } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Icon, ListRow, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { DetailRows, type DetailRow } from "./DetailRows";
import { QrBlock } from "./QrBlock";
import { useAppNavigation } from "../navigation/types";

// The page a customer holds up at the counter, the same for a bought voucher and for a happy hour,
// deal or promotion being redeemed: the QR first, then what it is, its details and the business.

export function CounterPage({
  code,
  title,
  rows,
  place,
  children,
}: {
  /** Left out when there's nothing to scan (spent, or not a member). */
  code?: string;
  title: string;
  rows: readonly DetailRow[];
  place: Place;
  /** Between the title and the details. */
  children?: React.ReactNode;
}) {
  const nav = useAppNavigation();
  return (
    <Screen flat>
      {code ? <QrBlock value={code} label="Show at the counter" valueClassName="text-primaryDeep" /> : null}
      {/* The offer as the big heading; no logo or business name here — the business row is lower, in Details. */}
      <Text className="mt-1 text-[24px] font-extrabold leading-[30px]">{title}</Text>
      {children}
      <Section title="Details">
        <DetailRows rows={rows} />
        <View className="mt-2">
          <ListRow tile={<Icon name="storefront-outline" size={22} color={colors.text} />} title={place.name} subtitle={place.address} onPress={() => nav.navigate("Place", { placeId: place.id })} last />
        </View>
      </Section>
    </Screen>
  );
}
