import React from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import { Avatar, Button, EmptyState, Icon, ListRow, Screen, Section, Text, type IconName } from "@sparkr/ui/components/kit";
import { CardStack } from "../../components/CardStack";
import { useAuth } from "../../context/AuthContext";
import { useCustomer } from "../../context/CustomerContext";
import type { DetailParamList } from "../../navigation/types";
import { useAppNavigation } from "../../navigation/types";

// Me (Feature 17): the one Sparkr account used for every membership, its member cards, then
// settings, help and terms. Bookings, tickets, saved deals and memories live under Activity.

type Route = Extract<keyof DetailParamList, "Account" | "Settings" | "Help" | "Terms">;

export default function MeScreen() {
  const nav = useAppNavigation();
  const { signOut } = useAuth();
  const c = useCustomer();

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

  // The profile as the page's pinned header, in place of a "Me" title: who's signed in, and
  // the way into Account. The whole row is the button.
  const header = (
    <Button
      variant="ghost"
      className="h-auto px-0 py-1 flex-row items-center justify-start gap-3 active:bg-transparent active:opacity-80"
      onPress={() => nav.navigate("Account")}
      accessibilityLabel={`${c.profile.name}, account`}
    >
      <Avatar name={c.profile.name} uri={c.profile.photoUri} size={48} solid />
      <View className="flex-1">
        <Text className="text-xl font-bold" numberOfLines={1}>
          {c.profile.name}
        </Text>
      </View>
      <Icon name="chevron-forward" size={20} color={colors.textMuted} />
    </Button>
  );

  return (
    // The same flat page as Discover, Events and Activity: the pinned top (the profile row here,
    // in place of a title), then titled sections.
    <Screen flat hub sticky overlap={false} bandContent={header}>
      {/* The member cards first: the thing a customer opens Me for at the counter. */}
      {c.memberships.length ? (
        <Section title="Member cards" tight>
          <CardStack memberships={c.memberships} onOpen={(placeId) => nav.navigate("Membership", { placeId })} />
        </Section>
      ) : (
        <EmptyState
          icon="card-outline"
          title="No member cards yet"
          detail="Join a business for free to collect coins there."
          action={
            <Button onPress={() => nav.navigate("Discover", { screen: "Search" })}>
              <Text>Find a business</Text>
            </Button>
          }
        />
      )}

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
