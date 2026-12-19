import React from "react";
import { Alert, type ImageSourcePropType } from "react-native";
import { colors } from "@sparkr/ui";
import { Avatar, Icon, ListRow, Screen, Section, type IconName } from "@sparkr/ui/components/kit";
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
  const links: { route: Route; icon: IconName; title: string }[] = [
    { route: "Settings", icon: "settings-outline", title: "Settings" },
    { route: "Help", icon: "help-buoy-outline", title: "Help & Support" },
    { route: "Terms", icon: "document-text-outline", title: "Terms & Conditions" },
  ];

  const logout = () =>
    Alert.alert("Log out?", undefined, [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: signOut },
    ]);

  return (
    // The same page as Discover, Events and Wallet: the short brand band with the title, the
    // round picture shortcuts straight under it, then titled sections of rows.
    <Screen flat hub sticky title="Me" overlap={false}>
      <NavCircles items={shortcuts.map((it) => ({ key: it.route, label: it.label, image: it.image, onPress: () => nav.navigate(it.route) }))} />

      <Section title="Account">
        <ListRow
          tile={<Avatar name={c.profile.name} uri={c.profile.photoUri} size={44} tone="accent" />}
          title={c.profile.name}
          subtitle={c.profile.email}
          onPress={() => nav.navigate("Account")}
          last
        />
      </Section>

      {/* Plain outline icons, no tiles, the same as the event and booking pages. */}
      <Section title="More">
        {links.map((it) => (
          <ListRow key={it.route} tile={<Icon name={it.icon} size={22} color={colors.text} />} title={it.title} onPress={() => nav.navigate(it.route)} />
        ))}
        <ListRow tile={<Icon name="log-out-outline" size={22} color={colors.coral} />} title="Log out" destructive chevron={false} onPress={logout} last />
      </Section>
    </Screen>
  );
}
