import React from "react";
import { Alert, View } from "react-native";
import { Avatar, Card, FeatureCard, ListCard, ListRow, Screen, Text, tileTone, type IconName } from "@sparkr/ui/components/kit";
import { useAuth } from "../../context/AuthContext";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import type { DetailParamList } from "../../navigation/types";
import { useAppNavigation } from "../../navigation/types";

// Me (Feature 17): the one Sparkr account used for every membership, then the customer's
// bookings, tickets, saved deals and posts, their photos, settings, help and terms.

type Route = Extract<keyof DetailParamList, "Bookings" | "Tickets" | "Saved" | "MyMemories" | "Account" | "Settings" | "Help" | "Terms">;

export default function MeScreen() {
  const nav = useAppNavigation();
  const { signOut } = useAuth();
  const c = useCustomer();
  const upcomingBookings = c.bookings.filter((b) => b.status === "upcoming").length + c.waitlist.length;
  const upcomingTickets = c.tickets.filter((t) => t.status === "valid" && daysUntil(c.eventOf(t.eventId)?.date ?? "1970-01-01") >= 0).length;
  const visits = Object.values(c.myCheckIns).reduce((n, v) => n + v, 0);

  const items: { route: Route; icon: IconName; title: string; description: string; meta?: string }[] = [
    { route: "Bookings", icon: "calendar", title: "Bookings", description: "Tables, appointments and waitlist spots.", meta: upcomingBookings ? `${upcomingBookings} upcoming` : undefined },
    { route: "Tickets", icon: "ticket", title: "My Tickets", description: "Event tickets with their QR codes.", meta: upcomingTickets ? `${upcomingTickets} upcoming` : undefined },
    { route: "Saved", icon: "bookmark", title: "Saved", description: "Deals and posts you've kept for later." },
    { route: "MyMemories", icon: "images", title: "My Memories", description: "Photos you've added to Memories walls." },
    { route: "Account", icon: "person", title: "Account", description: "Your name, photo, contact details and birthday." },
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
    <Screen
      hub
      title="Me"
      hero={
        <Card>
          <View className="flex-row items-center">
            <Avatar name={c.profile.name} uri={c.profile.photoUri} size={56} tone="accent" />
            <View className="flex-1 ml-3">
              <Text className="text-lg font-bold">{c.profile.name}</Text>
              <Text className="text-[13px] text-textMuted" numberOfLines={1}>
                {c.profile.email}
              </Text>
            </View>
          </View>
          <View className="flex-row mt-4 rounded-2xl bg-muted py-3">
            {[
              [String(c.memberships.length), "memberships"],
              [String(c.following.length), "following"],
              [String(visits), "check-ins"],
            ].map(([v, l], i) => (
              <View key={l} className={i > 0 ? "flex-1 items-center border-l border-border" : "flex-1 items-center"}>
                <Text className="font-extrabold text-base">{v}</Text>
                <Text className="text-[11px] text-textMuted">{l}</Text>
              </View>
            ))}
          </View>
        </Card>
      }
    >
      <View>
        {items.map((it, i) => (
          <FeatureCard key={it.route} icon={it.icon} tone={tileTone(i)} title={it.title} description={it.description} meta={it.meta} onPress={() => nav.navigate(it.route)} last={i === items.length - 1} />
        ))}
      </View>

      <ListCard>
        <ListRow icon="log-out" title="Log out" destructive chevron={false} onPress={logout} last />
      </ListCard>
    </Screen>
  );
}
