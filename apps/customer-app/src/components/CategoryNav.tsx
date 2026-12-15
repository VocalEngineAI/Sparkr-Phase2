import React from "react";
import { Image, ScrollView, View, type ImageSourcePropType } from "react-native";
import { Button, GUTTER, Text } from "@sparkr/ui/components/kit";
import { useAppNavigation } from "../navigation/types";

// The row of round category shortcuts on Discover, under the search: Hot Deals (every kind of
// offer a business can run), Gift Cards, All Stores, and the two business categories. Each is
// a pale circle holding a 3D illustration with its name underneath, in a strip that scrolls
// sideways. The pictures are Microsoft's Fluent Emoji 3D (MIT) in assets/categories: artwork,
// not UI icons, so they don't go through `Icon`.

type Nav = ReturnType<typeof useAppNavigation>;
type Item = { key: string; label: string; image: ImageSourcePropType; go: (nav: Nav) => void };

const ITEMS: Item[] = [
  { key: "deals", label: "Hot Deals", image: require("../../assets/categories/hot-deals.png"), go: (nav) => nav.navigate("Deals") },
  { key: "gift", label: "Gift Cards", image: require("../../assets/categories/gift-cards.png"), go: (nav) => nav.navigate("GiftCards") },
  { key: "all", label: "All Stores", image: require("../../assets/categories/all-stores.png"), go: (nav) => nav.navigate("Stores") },
  { key: "food", label: "Restaurants", image: require("../../assets/categories/restaurants.png"), go: (nav) => nav.navigate("Stores", { category: "restaurant" }) },
  { key: "salon", label: "Salons", image: require("../../assets/categories/salons.png"), go: (nav) => nav.navigate("Stores", { category: "nail_salon" }) },
];

const ITEM_W = 84;
const CIRCLE = 60;

/** `bleed`: the padding of the card it sits in, so the strip scrolls out to the card's edges. */
export function CategoryNav({ bleed = GUTTER }: { bleed?: number }) {
  const nav = useAppNavigation();
  return (
    <ScrollView
      horizontal
      overScrollMode="never"
      alwaysBounceHorizontal={false}
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -bleed }}
      contentContainerStyle={{ paddingHorizontal: Math.max(0, bleed - 12) }}
    >
      {ITEMS.map((it) => (
        <Button
          key={it.key}
          variant="ghost"
          className="h-auto px-0 py-1 flex-col gap-2 bg-transparent active:bg-transparent active:opacity-70"
          style={{ width: ITEM_W }}
          onPress={() => it.go(nav)}
          accessibilityLabel={it.label}
        >
          <View className="bg-muted items-center justify-center" style={{ width: CIRCLE, height: CIRCLE, borderRadius: CIRCLE / 2 }}>
            <Image source={it.image} style={{ width: 36, height: 36 }} resizeMode="contain" accessibilityIgnoresInvertColors />
          </View>
          <Text className="text-[13px] font-normal text-text" numberOfLines={1}>
            {it.label}
          </Text>
        </Button>
      ))}
    </ScrollView>
  );
}
