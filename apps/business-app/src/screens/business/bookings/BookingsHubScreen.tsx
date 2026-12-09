import React, { useState } from "react";
import { View } from "react-native";
import { mockReservations, mockWaitlist } from "@sparkr/shared";
import { Card, FeatureCard, IconCircle, Screen, Text } from "../../../components/business/kit";
import { PickerSheet } from "../../../components/business/Picker";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";
import { useBookings } from "../../../context/BookingsContext";
import { countdown, eventPhase } from "../../../components/business/events/common";

// Bookings: reservations/waitlist and events/tickets together, since both manage customer
// attendance at scheduled times.
//
// The scanner needs to know which event it's checking in so a ticket for a different one is
// turned away. With one event on sale it opens on that event straight away; with several a
// sheet asks which door you're on; with none it scans against every event.

export default function BookingsHubScreen({ navigation }: BookingsScreenProps<"BookingsHub">) {
  const today = mockReservations.filter((r) => r.dayOffset === 0 && r.status !== "cancelled");
  const covers = today.reduce((n, r) => n + r.partySize, 0);
  const { events } = useBookings();
  // On sale and still to come (a published event drops out once its date has passed).
  const published = events.filter((e) => ["upcoming", "today", "live"].includes(eventPhase(e)));
  const ticketsLeft = published.reduce((n, e) => n + e.ticketsTotal - e.ticketsSold, 0);
  const [pickEvent, setPickEvent] = useState(false);

  const openScanner = () => {
    if (published.length === 1) return navigation.navigate("TicketScanner", { eventId: published[0].id });
    if (published.length === 0) return navigation.navigate("TicketScanner");
    setPickEvent(true);
  };

  return (
    <Screen
      hub
      title="Bookings"
      subtitle="Reservations, waitlist and events"
      hero={
        <Card>
          <View className="flex-row items-end justify-between">
            <View>
              <Text className="text-xs text-textMuted">Bookings today</Text>
              <Text className="text-[28px] leading-9 font-extrabold mt-0.5">{today.length}</Text>
            </View>
            <Text className="text-sm font-semibold text-textMuted mb-1">{covers} guests expected</Text>
          </View>
          <View className="flex-row justify-between mt-4">
            {[
              { label: "Waitlist", value: String(mockWaitlist.length), icon: "people" as const, tone: "accent" as const },
              { label: "Events", value: String(published.length), icon: "ticket" as const, tone: "primary" as const },
              { label: "Tickets left", value: String(ticketsLeft), icon: "pricetag" as const, tone: "warning" as const },
            ].map((s) => (
              <View key={s.label} className="items-center w-[30%]">
                <IconCircle icon={s.icon} tone={s.tone} size={46} />
                <Text className="text-sm font-bold mt-1.5">{s.value}</Text>
                <Text className="text-[11px] text-textMuted">{s.label}</Text>
              </View>
            ))}
          </View>
        </Card>
      }
    >
      <View>
        <FeatureCard
          icon="restaurant"
          tone="primary"
          title="Reservations & Waitlist"
          description="Calendar, table availability, bookings, deposits, cancellations and waitlist."
          onPress={() => navigation.navigate("Reservations")}
        />
        <FeatureCard
          icon="ticket"
          tone="accent"
          title="Events & Tickets"
          description="Create events, publish tickets, set prices, quantities and promo codes."
          onPress={() => navigation.navigate("Events")}
        />
        <FeatureCard
          icon="qr-code"
          tone="warning"
          title="Ticket Scanner"
          description="Scan customer QR tickets at the event entrance and mark them as used."
          onPress={openScanner}
          last
        />
      </View>

      <PickerSheet
        visible={pickEvent}
        onClose={() => setPickEvent(false)}
        title="Which event?"
        subtitle="Tickets for any other event will be turned away."
        options={published.map((e) => ({
          key: e.id,
          label: e.title,
          description: `${countdown(e)} · ${e.checkedIn} of ${e.ticketsSold} checked in`,
          icon: "ticket-outline" as const,
        }))}
        onSelect={(id) => {
          setPickEvent(false);
          navigation.navigate("TicketScanner", { eventId: id });
        }}
      />
    </Screen>
  );
}
