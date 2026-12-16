import React from "react";
import { Alert, View, type ImageSourcePropType } from "react-native";
import { colors } from "@sparkr/ui";
import { Avatar, FeatureCard, Icon, ListCard, ListRow, OptionCard, Screen, Text, tileTone, type IconName } from "@sparkr/ui/components/kit";
import { NavCircles } from "../../components/CategoryNav";
import { useAuth } from "../../context/AuthContext";
import { useCustomer } from "../../context/CustomerContext";
import type { DetailParamList } from "../../navigation/types";
import { useAppNavigation } from "../../navigation/types";

// Me (Feature 17): the one Sparkr account used for every membership, then the customer's
// bookings, tickets, saved deals and posts, their photos, settings, help and terms.

type Route = Extract<keyof DetailParamList, "Bookings" | "Tickets" | "Saved" | "MyMemories" | "Account" | "Settings" | "Help" | "Terms">;

export default function MeScreen() {
  const nav = useAppNavigation();
  const { signOut } = useAuth();
  const c = useCustomer();

  // The customer's own things, as the round picture shortcuts Discover, Events and Wallet use.
  const shortcuts: { route: Route; label: string; image: ImageSourcePropType }[] = [
    { route: "Bookings", label: "Bookings", image: require("../../../assets/categories/bookings.png") },
    { route: "Tickets", label: "My Tickets", image: require("../../../assets/categories/my-tickets.png") },
    { route: "Saved", label: "Saved", image: require("../../../assets/categories/saved.png") },
    { route: "MyMemories", label: "Memories", image: require("../../../assets/categories/memories.png") },
  ];
  const items: { route: Route; icon: IconName; title: string; description: string }[] = [
    { route: "Settings", icon: "settings", title: "Settings", description: "Language and notifications." },
    { route: "Help", icon: "help-buoy", title: "Help & Support", description: "FAQs and how to reach Sparkr." },
    { route: "Terms", icon: "document-text", title: "Terms & Conditions", description: "Memberships, coins, payments and bookings." },
  ];

  const logout = () =>
    Alert.alert("Log out?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: signOut },
    ]);

  return (
    // Laid out like Discover, Events and Wallet: the short brand band with the title, then the
    // account (tap to edit it), the picture shortcuts, and the settings list.
    <Screen hub title="Me" overlap={false}>
      <OptionCard onPress={() => nav.navigate("Account")} accessibilityLabel="Your account">
        <Avatar name={c.profile.name} uri={c.profile.photoUri} size={56} tone="accent" />
        <View className="flex-1 ml-3">
          <Text className="text-lg font-bold">{c.profile.name}</Text>
          <Text className="text-[13px] text-textMuted" numberOfLines={1}>
            {c.profile.email}
          </Text>
        </View>
        <Icon name="chevron-forward" size={18} color={colors.textMuted} />
      </OptionCard>

      <NavCircles items={shortcuts.map((it) => ({ key: it.route, label: it.label, image: it.image, onPress: () => nav.navigate(it.route) }))} />

      <View>
        {items.map((it, i) => (
          <FeatureCard key={it.route} icon={it.icon} tone={tileTone(i)} title={it.title} description={it.description} onPress={() => nav.navigate(it.route)} last={i === items.length - 1} />
        ))}
      </View>

      <ListCard>
        <ListRow icon="log-out" title="Log out" destructive chevron={false} onPress={logout} last />
      </ListCard>
    </Screen>
  );
}
