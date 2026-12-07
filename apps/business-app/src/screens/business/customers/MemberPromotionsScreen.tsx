import React, { useState } from "react";
import { Switch, View } from "react-native";
import { colors } from "@sparkr/ui";
import { mockMemberPromotions } from "@sparkr/shared";
import { Badge, InfoBanner, LinkButton, ListCard, notYet, Screen, Section, Text } from "../../../components/business/kit";

// Feature 13: daily / weekly / time-specific / holiday offers for members. Customers have no
// tiers: every member holds the same card and sees the same offers.

const PROMO_KIND = { daily: "Daily", weekly: "Weekly", time_specific: "Time-specific", holiday: "Holiday" } as const;

export default function MemberPromotionsScreen() {
  const [promos, setPromos] = useState(mockMemberPromotions);

  return (
    <Screen>
      <Section
        title="Offers & holiday promotions"
        action={<LinkButton label="New" onPress={() => notYet("New promotion", "Daily, weekly, time-specific or holiday offers for members.")} />}
      >
        <ListCard>
          {promos.map((p, i) => (
            <View key={p.id} className={`flex-row items-center py-3.5 ${i < promos.length - 1 ? "border-b border-border" : ""}`}>
              <View className="flex-1 mr-3">
                <Text className="font-semibold">{p.title}</Text>
                <View className="flex-row items-center gap-2 mt-1">
                  <Badge label={PROMO_KIND[p.kind]} />
                  <Text className="text-xs text-textMuted">{p.schedule}</Text>
                </View>
              </View>
              <Switch
                value={p.active}
                onValueChange={(v) => setPromos((list) => list.map((x) => (x.id === p.id ? { ...x, active: v } : x)))}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
                ios_backgroundColor={colors.border}
                accessibilityLabel={p.title}
              />
            </View>
          ))}
        </ListCard>
      </Section>

      <InfoBanner icon="people-outline" text="Every member gets the same card and the same offers, so a promotion reaches all of them." />
    </Screen>
  );
}
