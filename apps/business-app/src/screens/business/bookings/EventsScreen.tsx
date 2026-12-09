import React, { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import { mockEventInfluencers, type BusinessEvent } from "@sparkr/shared";
import { Button, Card, EmptyState, InfoBanner, money, ProgressBar, Screen, Segmented, StatGrid, Text, useHeaderButton } from "../../../components/business/kit";
import { countdown, eventPhase, moneyOf, soldPct, timeRange } from "../../../components/business/events/common";
import { EventCard, StatusChip } from "../../../components/business/events/EventCard";
import { NewEventSheet } from "../../../components/business/events/NewEventSheet";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";
import { useBookings } from "../../../context/BookingsContext";

// Events & tickets (slides 48–49). The next event sits on top with its countdown, sales and
// a one-tap door scanner; then the numbers across all events, and Upcoming / Drafts / Past
// tabs of event cards. Where an event sits comes from its date, so a published event moves
// to Past by itself once it's over. Sparkr takes 10% of every ticket sale.

export { SPARKR_TICKET_FEE } from "../../../components/business/events/common";

type Tab = "upcoming" | "draft" | "past";
const tabOf = (e: BusinessEvent): Tab => {
  const p = eventPhase(e);
  return p === "draft" ? "draft" : p === "past" ? "past" : "upcoming";
};

const commissionOf = (id: string) =>
  mockEventInfluencers.filter((i) => i.eventId === id).reduce((n, i) => n + i.ticketsSold * i.commissionPerTicket, 0);

const EMPTY: Record<Tab, { title: string; detail: string }> = {
  upcoming: { title: "Nothing on sale", detail: "Create an event and publish it to start selling tickets in the Sparkr app." },
  draft: { title: "No drafts", detail: "Save an event as a draft to finish it later. Drafts stay private." },
  past: { title: "No past events yet", detail: "Events you've hosted show up here with their sales and check-ins." },
};

export default function EventsScreen({ navigation }: BookingsScreenProps<"Events">) {
  const { events } = useBookings();
  const [tab, setTab] = useState<Tab>("upcoming");
  const [newVisible, setNewVisible] = useState(false);

  useHeaderButton(navigation, { label: "New", icon: "add", onPress: () => setNewVisible(true) });

  const byTab = (t: Tab) => events.filter((e) => tabOf(e) === t);
  const upcoming = byTab("upcoming").sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime));
  const past = byTab("past").sort((a, b) => b.date.localeCompare(a.date));
  const drafts = byTab("draft").sort((a, b) => a.date.localeCompare(b.date));
  const shown = tab === "upcoming" ? upcoming : tab === "draft" ? drafts : past;
  const next = upcoming[0];

  const sold = upcoming.reduce((n, e) => n + e.ticketsSold, 0);
  const toSell = upcoming.reduce((n, e) => n + Math.max(0, e.ticketsTotal - e.ticketsSold), 0);
  const earned = [...upcoming, ...past].reduce((n, e) => n + moneyOf(e, commissionOf(e.id)).net, 0);
  const pastSold = past.reduce((n, e) => n + e.ticketsSold, 0);
  const showUp = pastSold ? Math.round((past.reduce((n, e) => n + e.checkedIn, 0) / pastSold) * 100) : null;

  const open = (e: BusinessEvent) => navigation.navigate("EventDetail", { eventId: e.id });

  return (
    <Screen
      hero={
        next ? (
          <Card>
            <View className="flex-row items-center justify-between">
              <Text className="text-[11px] font-bold tracking-[1.5px] text-primaryDeep">NEXT UP · {countdown(next).toUpperCase()}</Text>
              <StatusChip e={next} />
            </View>
            <Text className="text-xl font-extrabold mt-2" numberOfLines={2}>
              {next.title}
            </Text>
            <Text className="text-sm text-textMuted mt-0.5" numberOfLines={1}>
              {next.when.split(" · ")[0]} · {timeRange(next)}
            </Text>
            <ProgressBar pct={soldPct(next)} className="mt-3" />
            <Text className="text-xs text-textMuted mt-1.5">
              <Text className="text-xs font-bold text-text">{next.ticketsSold}</Text> of {next.ticketsTotal} tickets sold ·{" "}
              {money(moneyOf(next, commissionOf(next.id)).net)} yours so far
            </Text>
            <View className="flex-row gap-2 mt-4">
              <Button className="flex-1" onPress={() => navigation.navigate("TicketScanner", { eventId: next.id })}>
                <Ionicons name="qr-code-outline" size={17} color={colors.onPrimary} />
                <Text>Scan tickets</Text>
              </Button>
              <Button variant="secondary" className="flex-1" onPress={() => open(next)}>
                <Text>View event</Text>
              </Button>
            </View>
          </Card>
        ) : undefined
      }
    >
      <StatGrid
        items={[
          { label: "Tickets sold", value: String(sold), hint: "Upcoming events" },
          { label: "Still to sell", value: String(toSell), hint: `Across ${upcoming.length} ${upcoming.length === 1 ? "event" : "events"}` },
          { label: "Your earnings", value: money(earned), hint: "After Sparkr's 10%", tone: "success" },
          { label: "Show-up rate", value: showUp === null ? "–" : `${showUp}%`, hint: "Past events" },
        ]}
      />

      <Segmented
        options={[
          ["upcoming", `Upcoming (${upcoming.length})`],
          ["draft", `Drafts (${drafts.length})`],
          ["past", `Past (${past.length})`],
        ]}
        value={tab}
        onChange={setTab}
      />

      {shown.length === 0 ? (
        <View>
          <EmptyState icon="ticket-outline" title={EMPTY[tab].title} detail={EMPTY[tab].detail} />
          {tab !== "past" ? (
            <Button className="self-center px-5 -mt-4" onPress={() => setNewVisible(true)}>
              <Ionicons name="add" size={18} color={colors.onPrimary} />
              <Text>Create an event</Text>
            </Button>
          ) : null}
        </View>
      ) : (
        <View className="gap-3">
          {shown.map((e) => (
            <EventCard key={e.id} e={e} commission={commissionOf(e.id)} onPress={() => open(e)} />
          ))}
        </View>
      )}

      <InfoBanner
        icon="card-outline"
        text="Customers buy tickets in the Sparkr app and the money goes to you through Stripe Connect. Sparkr takes 10% of every ticket sale. Drafts stay private until you publish."
      />

      <NewEventSheet
        visible={newVisible}
        onClose={() => setNewVisible(false)}
        onCreated={(eventId) => navigation.navigate("EventDetail", { eventId })}
      />
    </Screen>
  );
}
