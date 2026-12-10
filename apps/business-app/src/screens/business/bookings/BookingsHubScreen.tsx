import React, { useState } from "react";
import { View } from "react-native";
import { FeatureCard, HubStats, Screen } from "../../../components/business/kit";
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
  const { events, reservations } = useBookings();
  // On sale and still to come (a published event drops out once its date has passed).
  const today = reservations.filter((r) => r.dayOffset === 0 && r.status !== "cancelled");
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
        <HubStats
          items={[
            { label: "Reservations\ntoday", value: String(today.length), icon: "restaurant", tone: "accent" },
            { label: "Upcoming\nevents", value: String(published.length), icon: "ticket", tone: "primary" },
            { label: "Tickets\nleft", value: String(ticketsLeft), icon: "pricetag", tone: "warning" },
          ]}
        />
      }
    >
      <View>
        <FeatureCard
          icon="restaurant"
          tone="primary"
          title="Reservations & Waitlist"
          description="Bookings, deposits and the waitlist."
          onPress={() => navigation.navigate("Reservations")}
        />
        <FeatureCard
          icon="ticket"
          tone="accent"
          title="Events & Tickets"
          description="Sell tickets and promo codes."
          onPress={() => navigation.navigate("Events")}
        />
        <FeatureCard
          icon="qr-code"
          tone="warning"
          title="Ticket Scanner"
          description="Check guests in at the door."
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
          label: `${e.title} · ${countdown(e)}`,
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
