import React from "react";
import { View } from "react-native";
import type { CustomerNotification } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { EmptyState, Icon, LinkButton, OptionCard, Screen, Section, Text, type IconName } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation } from "../../navigation/types";

// What's happened: deals starting at followed businesses, coins earned, tickets, bookings, gift
// cards and member offers. Tapping one opens what it's about. Each row leads with a plain
// outline icon (no coloured tile), the same as every other row in the app.

const KIND: Record<CustomerNotification["kind"], IconName> = {
  deal: "flash-outline",
  coins: "cash-outline",
  ticket: "ticket-outline",
  booking: "calendar-outline",
  event: "sparkles-outline",
  gift: "gift-outline",
  offer: "pricetag-outline",
};

export default function NotificationsScreen() {
  const nav = useAppNavigation();
  const { notifications, markAllRead, markRead, tickets } = useCustomer();

  const open = (n: CustomerNotification) => {
    markRead(n.id);
    if (n.kind === "ticket" && n.eventId) {
      const t = tickets.find((x) => x.eventId === n.eventId && x.status === "valid");
      return t ? nav.navigate("Ticket", { ticketId: t.id }) : nav.navigate("Event", { eventId: n.eventId });
    }
    if (n.kind === "booking") return nav.navigate("Bookings");
    if (n.kind === "gift") return nav.navigate("Wallet", { screen: "WalletHub", params: { tab: "gifts" } });
    if (n.kind === "coins" && n.placeId) return nav.navigate("Membership", { placeId: n.placeId });
    if (n.eventId) return nav.navigate("Event", { eventId: n.eventId });
    if (n.placeId) nav.navigate("Place", { placeId: n.placeId });
  };

  const unread = notifications.some((n) => !n.read);

  return (
    <Screen flat>
      {notifications.length ? (
        <Section title="Recent" action={unread ? <LinkButton label="Mark all read" onPress={markAllRead} /> : undefined}>
          {notifications.map((n, i) => (
            <OptionCard key={n.id} className={cn(i < notifications.length - 1 && "mb-3")} onPress={() => open(n)} accessibilityLabel={n.title}>
              <View className="mr-3">
                <Icon name={KIND[n.kind]} size={22} color={colors.text} />
              </View>
              <View className="flex-1">
                <Text className={cn("text-[15px]", n.read ? "font-semibold" : "font-bold")} numberOfLines={1}>
                  {n.title}
                </Text>
                <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={2}>
                  {n.detail}
                </Text>
              </View>
              <View className="items-end ml-2 gap-1.5">
                <Text className="text-[11px] text-textMuted">{n.time}</Text>
                {!n.read ? <View className="w-2.5 h-2.5 rounded-full bg-coral" /> : null}
              </View>
            </OptionCard>
          ))}
        </Section>
      ) : (
        <EmptyState icon="notifications-outline" title="Nothing yet" detail="Follow a business to hear when its deals start." />
      )}
    </Screen>
  );
}
