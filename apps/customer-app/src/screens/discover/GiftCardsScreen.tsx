import React, { useState } from "react";
import { View } from "react-native";
import { colors } from "@sparkr/ui";
import { EmptyState, Icon, money, OptionCard, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { Photo } from "../../components/Photo";
import { GiftCardSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { CATEGORY, distanceMi } from "../../lib/places";
import { useAppNavigation } from "../../navigation/types";

// Gift cards on sale (Feature 6), from Discover's category row: every business that sells
// them, nearest first, with the amounts it offers. A tap opens the gift card sheet to buy one
// for a friend. The customer's own gift cards are under Activity.

export default function GiftCardsScreen() {
  const nav = useAppNavigation();
  const { places } = useCustomer();
  const [placeId, setPlaceId] = useState<string | null>(null);
  const selling = places.filter((p) => p.giftCardAmounts.length).sort((a, b) => distanceMi(a) - distanceMi(b));

  return (
    <>
      <Screen flat>
        {selling.length ? (
          <Section title="Send a gift card">
            {selling.map((p, i) => (
              <OptionCard key={p.id} className={i < selling.length - 1 ? "mb-3" : undefined} pad="p-3" onPress={() => setPlaceId(p.id)} accessibilityLabel={`Gift card for ${p.name}`}>
                <View>
                  <Photo uri={p.cover} icon={CATEGORY[p.category].icon} style={{ width: 64, height: 64, borderRadius: 16 }} />
                  <View className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-goldTint border-2 border-surface items-center justify-center">
                    <Icon name="gift" size={14} color={colors.gold} />
                  </View>
                </View>
                <View className="flex-1 ml-3">
                  <Text className="font-bold text-[15px]" numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
                    {CATEGORY[p.category].label}
                  </Text>
                  <Text className="text-xs font-semibold text-primaryDeep mt-1" numberOfLines={1}>
                    {p.giftCardAmounts.map((a) => money(a)).join(" · ")}
                  </Text>
                </View>
                <Icon name="chevron-forward" size={18} color={colors.textMuted} style={{ marginLeft: 8 }} />
              </OptionCard>
            ))}
          </Section>
        ) : (
          <EmptyState icon="gift-outline" title="No gift cards on sale yet" />
        )}
      </Screen>
      {placeId ? <GiftCardSheet placeId={placeId} visible onClose={() => setPlaceId(null)} onSent={(id) => nav.navigate("GiftCard", { giftCardId: id })} /> : null}
    </>
  );
}
