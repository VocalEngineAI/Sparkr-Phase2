import React, { useState } from "react";
import { ScrollView, View } from "react-native";
import { type BusinessEvent } from "@sparkr/shared";
import { Button, EmptyState, IconTile, LinkButton, OptionCard, Screen, Section, Segmented, Text, useHeaderButton, type JumpLink } from "../../../components/business/kit";
import { eventPhase } from "../../../components/business/events/common";
import { EventTile, NextUpCard, PosterCard, venueShort } from "../../../components/business/events/EventPoster";
import { NewEventSheet } from "../../../components/business/events/NewEventSheet";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";
import { useBookings } from "../../../context/BookingsContext";

// Events & tickets (slides 48–51), business side, laid out after the reference's "Explore
// events" screen: the next event floats over the band on its own photo with the door scanner
// one tap away; then a carousel of poster cards for the rest of what's on sale; the venues as
// category tiles (tap one to narrow the page to it); then Upcoming / Drafts / Past tabs of
// photo cards. Where an event sits comes from its date, so a published event moves to Past on
// its own once it's over. Create, publish, promo codes, influencer promotion and the sales dashboard live on
// each event's page. Sparkr takes 10% of every ticket sale.

type Tab = "upcoming" | "draft" | "past";
const tabOf = (e: BusinessEvent): Tab => {
  const p = eventPhase(e);
  return p === "draft" ? "draft" : p === "past" || p === "cancelled" ? "past" : "upcoming";
};

const EMPTY: Record<Tab, { title: string; detail: string }> = {
  upcoming: { title: "Nothing on sale", detail: "Create an event and publish it to start selling tickets in the Sparkr app." },
  draft: { title: "No drafts", detail: "Save an event as a draft to finish it later. Drafts stay private." },
  past: { title: "No past events yet", detail: "Events you've hosted show up here with their sales and check-ins." },
};

export default function EventsScreen({ navigation }: BookingsScreenProps<"Events">) {
  const { events } = useBookings();
  const [venue, setVenue] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [newVisible, setNewVisible] = useState(false);

  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setNewVisible(true) });

  const open = (e: BusinessEvent) => navigation.navigate("EventDetail", { eventId: e.id });

  const byDate = (a: BusinessEvent, b: BusinessEvent) => (a.date + a.startTime).localeCompare(b.date + b.startTime);
  const filtered = venue ? events.filter((e) => e.venue === venue) : events;
  const onSale = filtered.filter((e) => ["upcoming", "today", "live"].includes(eventPhase(e))).sort(byDate);
  const byTab = (t: Tab) => filtered.filter((e) => tabOf(e) === t);
  const upcoming = byTab("upcoming").sort(byDate);
  const drafts = byTab("draft").sort(byDate);
  const past = byTab("past").sort((a, b) => b.date.localeCompare(a.date));
  const listed = tab === "upcoming" ? upcoming : tab === "draft" ? drafts : past;

  // Venues as the reference's category tiles; tapping one filters the page to it.
  const venues = Array.from(new Set(events.map((e) => e.venue))).map((v) => ({ venue: v, count: events.filter((e) => e.venue === v).length }));

  // The next event is the hero; Popular is the top three on sale, by sell-through.
  const next = events.filter((e) => ["upcoming", "today", "live"].includes(eventPhase(e))).sort(byDate)[0];
  const carousel = [...onSale].sort((a, b) => b.ticketsSold / b.ticketsTotal - a.ticketsSold / a.ticketsTotal).slice(0, 3);

  const jumpLinks: JumpLink[] = [
    ...(carousel.length ? [{ key: "popular", label: "Popular", icon: "flame-outline" as const }] : []),
    ...(venues.length > 1 ? [{ key: "venues", label: "Venues", icon: "storefront-outline" as const }] : []),
    { key: "events", label: "Events", icon: "ticket-outline" },
  ];

  return (
    // Like the Wallet: the hero sits inside the band and the page starts below the band edge,
    // so the jump links lead the content instead of crowding the card.
    <Screen
      jumpLinks={jumpLinks}
      overlap={false}
      hero={
        next ? (
          <NextUpCard e={next} onScan={() => navigation.navigate("TicketScanner", { eventId: next.id })} />
        ) : undefined
      }
    >
      {carousel.length ? (
        <Section id="popular" title="Popular">
          <ScrollView overScrollMode="never" alwaysBounceHorizontal={false} horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
            {carousel.map((e) => (
              <PosterCard key={e.id} e={e} onPress={() => open(e)} />
            ))}
          </ScrollView>
        </Section>
      ) : null}

      {venues.length > 1 ? (
        <Section id="venues" title="Venues">
          <View className="flex-row flex-wrap justify-between">
            {venues.map(({ venue: v, count }, i) => {
              const on = venue === v;
              return (
                <OptionCard
                  key={v}
                  selected={on}
                  pad="p-3"
                  className="mb-2.5"
                  style={{ width: "48.5%" }}
                  onPress={() => setVenue(on ? null : v)}
                  accessibilityLabel={`${venueShort(v)}, ${count} events${on ? ", selected" : ""}`}
                >
                  <IconTile icon="storefront-outline" tone={i % 2 ? "accent" : "primary"} size={40} />
                  <View className="flex-1 ml-2.5">
                    <Text className="text-sm font-bold" numberOfLines={1}>
                      {venueShort(v)}
                    </Text>
                    <Text className="text-[11px] text-textMuted">
                      {count} {count === 1 ? "event" : "events"}
                    </Text>
                  </View>
                </OptionCard>
              );
            })}
          </View>
        </Section>
      ) : null}

      <Section
        id="events"
        title={venue ? `Events at ${venueShort(venue)}` : "All events"}
        action={venue ? <LinkButton label="All venues" onPress={() => setVenue(null)} /> : undefined}
      >
        <View className="mb-4">
          <Segmented
            options={[
              ["upcoming", `Upcoming (${upcoming.length})`],
              ["draft", `Drafts (${drafts.length})`],
              ["past", `Past (${past.length})`],
            ]}
            value={tab}
            onChange={setTab}
          />
        </View>
        {listed.length === 0 ? (
          <EmptyState
            icon="ticket-outline"
            title={venue ? `Nothing here at ${venueShort(venue)}` : EMPTY[tab].title}
            detail={venue ? "Pick another venue or show all venues." : EMPTY[tab].detail}
            action={
              venue || tab === "past" ? undefined : (
                <Button className="px-5" onPress={() => setNewVisible(true)}>
                  <Text>New event</Text>
                </Button>
              )
            }
          />
        ) : (
          <View className="gap-5">
            {listed.map((e) => (
              <EventTile key={e.id} e={e} onPress={() => open(e)} />
            ))}
          </View>
        )}
      </Section>

      <NewEventSheet visible={newVisible} onClose={() => setNewVisible(false)} onCreated={(eventId) => navigation.navigate("EventDetail", { eventId })} />
    </Screen>
  );
}
