import React, { useState } from "react";
import { View } from "react-native";
import { Button, EmptyState, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { WaitlistRow } from "../../components/ActivityRows";
import { BookingCard } from "../../components/BookingCard";
import { SlidingTabs } from "../../components/SlidingTabs";
import { useCustomer } from "../../context/CustomerContext";
import { useAppNavigation } from "../../navigation/types";

// Bookings (Feature 16; Activity → View all): waitlist spots live now, upcoming tables and
// appointments, and the past (done or cancelled), behind the same pinned Upcoming / Past tabs
// as My Tickets. Each booking is the reservation slip from Activity (`BookingCard`) and opens
// its page.

const TABS = [
  ["upcoming", "Upcoming"],
  ["past", "Past"],
] as const;

export default function BookingsScreen() {
  const nav = useAppNavigation();
  const { bookings, waitlist } = useCustomer();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const list = bookings
    .filter((b) => (tab === "upcoming" ? b.status === "upcoming" : b.status !== "upcoming"))
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) * (tab === "past" ? -1 : 1));

  return (
    <Screen flat sticky bandContent={<SlidingTabs bleed options={TABS} value={tab} onChange={setTab} />}>
      {tab === "upcoming" && waitlist.length ? (
        <Section title="Waitlist">
          {waitlist.map((w, i) => (
            <WaitlistRow key={w.id} w={w} last={i === waitlist.length - 1} />
          ))}
        </Section>
      ) : null}

      {list.length ? (
        <View className={cn("gap-3", tab === "upcoming" && waitlist.length ? "mt-3" : "pt-3")}>
          {list.map((b) => (
            <BookingCard key={b.id} b={b} onOpen={() => nav.navigate("Booking", { bookingId: b.id })} />
          ))}
        </View>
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
