import React, { useState } from "react";
import { Alert, View } from "react-native";
import type { Booking } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Badge, Button, EmptyState, Icon, OptionCard, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { useToast } from "@sparkr/ui/components/Toast";
import { cn } from "@sparkr/ui/lib/utils";
import { PlaceMark } from "../../components/PlaceCards";
import { SlidingTabs } from "../../components/SlidingTabs";
import { useCustomer } from "../../context/CustomerContext";
import { clock, relDay } from "../../lib/format";
import { useAppNavigation } from "../../navigation/types";

// Bookings (Feature 16; Activity → More): waitlist spots live now, upcoming tables and
// appointments, and the past (done or cancelled), behind the same pinned Upcoming / Past tabs
// as My Tickets. Each booking opens its page.

const TABS = [
  ["upcoming", "Upcoming"],
  ["past", "Past"],
] as const;

export function BookingRow({ b, onPress, last }: { b: Booking; onPress: () => void; last?: boolean }) {
  const { placeOf } = useCustomer();
  const place = placeOf(b.placeId);
  const done = b.status !== "upcoming";
  return (
    <OptionCard className={cn(!last && "mb-3")} onPress={onPress} accessibilityLabel={`${place.name} booking`}>
      <PlaceMark place={place} size={44} />
      <View className="flex-1 ml-3">
        <Text className={cn("font-bold text-[15px]", done && "text-textMuted")} numberOfLines={1}>
          {place.name}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5">
          {relDay(b.date)} · {clock(b.time)} · {b.party} {b.party === 1 ? "guest" : "guests"}
        </Text>
      </View>
      {b.status === "cancelled" ? <Badge label="Cancelled" tone="neutral" /> : b.status === "completed" ? <Badge label="Done" tone="neutral" /> : b.pending ? <Badge label="Pending" tone="warning" /> : b.special ? <Badge label="Special" tone="accent" /> : <Icon name="chevron-forward" size={18} color={colors.textMuted} />}
    </OptionCard>
  );
}

export default function BookingsScreen() {
  const nav = useAppNavigation();
  const { bookings, waitlist, placeOf, leaveWaitlist } = useCustomer();
  const toast = useToast();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const list = bookings
    .filter((b) => (tab === "upcoming" ? b.status === "upcoming" : b.status !== "upcoming"))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) * (tab === "past" ? -1 : 1));

  return (
    <Screen flat sticky bandContent={<SlidingTabs bleed options={TABS} value={tab} onChange={setTab} />}>
      {tab === "upcoming" && waitlist.length ? (
        <Section title="Waitlist">
          {waitlist.map((w) => {
            const place = placeOf(w.placeId);
            return (
              <View key={w.id} className="flex-row items-center py-3 border-b border-border">
                <View className="w-12 h-12 rounded-2xl bg-primaryTint items-center justify-center">
                  <Text className="text-[10px] font-bold text-primaryDeep">NO.</Text>
                  <Text className="text-base font-extrabold text-primaryDeep -mt-0.5">{w.position}</Text>
                </View>
                <View className="flex-1 ml-3">
                  <Text className="font-bold text-[15px]">{place.name}</Text>
                  <Text className="text-xs text-textMuted mt-0.5">
                    About {w.quoteMins} min · party of {w.party} · joined {w.joinedAt}
                  </Text>
                </View>
                <Button
                  variant="ghost"
                  size="sm"
                  onPress={() =>
                    Alert.alert(`Leave the waitlist at ${place.name}?`, undefined, [
                      { text: "Stay", style: "cancel" },
                      {
                        text: "Leave",
                        style: "destructive",
                        onPress: () => {
                          leaveWaitlist(w.id);
                          toast.info("You've left the waitlist");
                        },
                      },
                    ])
                  }
                >
                  <Text className="text-coral">Leave</Text>
                </Button>
              </View>
            );
          })}
        </Section>
      ) : null}

      {list.length ? (
        <Section title={tab === "upcoming" ? "Reservations" : "Past"}>
          {list.map((b, i) => (
            <BookingRow key={b.id} b={b} onPress={() => nav.navigate("Booking", { bookingId: b.id })} last={i === list.length - 1} />
          ))}
        </Section>
      ) : tab === "upcoming" && waitlist.length ? null : (
        <EmptyState
          icon="calendar-outline"
          title={tab === "upcoming" ? "Nothing booked" : "No past bookings"}
          action={
            tab === "upcoming" ? (
              <Button onPress={() => nav.navigate("Discover", { screen: "Search", params: { category: "restaurant" } })}>
                <Text>Find a table</Text>
              </Button>
            ) : undefined
          }
        />
      )}
    </Screen>
  );
}
