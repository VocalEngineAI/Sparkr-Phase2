import React from "react";
import { Image, ScrollView, StyleSheet, View, type ImageSourcePropType } from "react-native";
import { colors } from "@sparkr/ui";
import { Card, GUTTER, OptionCard, Text, toneColors } from "@sparkr/ui/components/kit";
import { useAppNavigation } from "../navigation/types";

// What you can do on Sparkr, on Discover, after the reference app's split feature cards: a
// tinted square panel holding the Fluent Emoji 3D artwork (assets/categories, the same pictures
// as the category row), then a bold title and one line on what the feature does. Each card
// opens its feature. `CoinsSteps` is the reference's "… in 3 easy steps" block, for the thing
// new customers ask about most: how coins work.

type Nav = ReturnType<typeof useAppNavigation>;
type Tone = Parameters<typeof toneColors>[0];
type Feature = { key: string; title: string; detail: string; image: ImageSourcePropType; tone: Tone; go: (nav: Nav) => void };

const FEATURES: Feature[] = [
  {
    key: "cards",
    title: "One card for every business",
    detail: "Join free in a tap; the card lives in your Wallet.",
    image: require("../../assets/categories/member-cards.png"),
    tone: "primary",
    go: (nav) => nav.navigate("Wallet", { screen: "WalletHub", params: { tab: "cards" } }),
  },
  {
    key: "deals",
    title: "Deals you'll actually use",
    detail: "Happy hours, member promos and coupons near you.",
    image: require("../../assets/categories/hot-deals.png"),
    tone: "warning",
    go: (nav) => nav.navigate("Deals"),
  },
  {
    key: "gifts",
    title: "Send a gift card",
    detail: "Pick a business, add a note; they claim it in the app.",
    image: require("../../assets/categories/gift-cards.png"),
    tone: "accent",
    go: (nav) => nav.navigate("GiftCards"),
  },
  {
    key: "events",
    title: "Events & tickets",
    detail: "Buy in the app, scan the QR at the door.",
    image: require("../../assets/categories/my-tickets.png"),
    tone: "success",
    go: (nav) => nav.navigate("Events", { screen: "EventsHub" }),
  },
  {
    key: "bookings",
    title: "Book a table or join the waitlist",
    detail: "See your place in line without standing in it.",
    image: require("../../assets/categories/bookings.png"),
    tone: "primary",
    go: (nav) => nav.navigate("Bookings"),
  },
  {
    key: "memories",
    title: "Share your visits",
    detail: "Add a photo to a business's Memories wall.",
    image: require("../../assets/categories/memories.png"),
    tone: "accent",
    go: (nav) => nav.navigate("MyMemories"),
  },
  {
    key: "saved",
    title: "Save deals and posts",
    detail: "Tap the bookmark; find them again in Saved.",
    image: require("../../assets/categories/saved.png"),
    tone: "warning",
    go: (nav) => nav.navigate("Saved"),
  },
];

const CARD_W = 292;
const CARD_H = 140;
const PANEL_W = 112;

/** The sideways row of feature cards, with the next one peeking in from the edge. */
export function FeatureCards() {
  const nav = useAppNavigation();
  return (
    <ScrollView
      horizontal
      overScrollMode="never"
      alwaysBounceHorizontal={false}
      showsHorizontalScrollIndicator={false}
      className="-mx-5"
      contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 6, gap: 12 }}
    >
      {FEATURES.map((f) => {
        const tone = toneColors(f.tone);
        return (
          <View key={f.key} style={{ width: CARD_W }}>
            <OptionCard pad="p-0" className="overflow-hidden" style={{ minHeight: CARD_H, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.muted }} onPress={() => f.go(nav)} accessibilityLabel={f.title}>
              {/* The art panel: a tint, with a soft white tile behind the picture as in the reference. */}
              <View style={{ width: PANEL_W, alignSelf: "stretch", backgroundColor: tone.bg, alignItems: "center", justifyContent: "center" }}>
                <View style={{ width: 72, height: 72, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.55)", alignItems: "center", justifyContent: "center" }}>
                  <Image source={f.image} style={{ width: 52, height: 52 }} resizeMode="contain" accessibilityIgnoresInvertColors />
                </View>
              </View>
              <View className="flex-1 px-4 py-4 justify-center">
                <Text className="text-[15px] font-bold" style={{ lineHeight: 21 }} numberOfLines={2}>
                  {f.title}
                </Text>
                <Text className="text-[13px] text-textMuted mt-1" style={{ lineHeight: 18 }} numberOfLines={2}>
                  {f.detail}
                </Text>
              </View>
            </OptionCard>
          </View>
        );
      })}
    </ScrollView>
  );
}

const STEPS = ["Join a business — it's free.", "Show your card at the counter.", "Spend coins like cash there."];

/** The reference's "in 3 easy steps" block, for coins: numbered steps on a tint, art beside. */
export function CoinsSteps() {
  return (
    <Card tone="tint" className="flex-row items-center p-5">
      <View className="flex-1 pr-3">
        <Text className="text-lg font-bold" style={{ lineHeight: 24 }}>
          Coins in 3 easy steps
        </Text>
        <View className="mt-3 gap-2">
          {STEPS.map((s, i) => (
            <View key={s} className="flex-row items-center gap-2.5">
              <View className="w-6 h-6 rounded-full bg-primaryDeep items-center justify-center">
                <Text className="text-xs font-bold text-white" style={{ lineHeight: 16 }}>
                  {i + 1}
                </Text>
              </View>
              <Text className="text-sm flex-1" style={{ lineHeight: 20 }}>
                {s}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <Image source={require("../../assets/categories/member-cards.png")} style={{ width: 76, height: 76 }} resizeMode="contain" accessibilityIgnoresInvertColors />
    </Card>
  );
}
