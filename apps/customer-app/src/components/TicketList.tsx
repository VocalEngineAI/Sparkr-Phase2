import React from "react";
import { View } from "react-native";
import type { OwnedTicket } from "@sparkr/shared";
import { EmptyState, Section } from "@sparkr/ui/components/kit";
import { TicketStub } from "./Tickets";
import { useCustomer } from "../context/CustomerContext";
import { daysUntil } from "../lib/format";

// My Tickets (docs/07): every ticket bought, upcoming or past, each as a portrait event ticket
// (`TicketStub`); a tap opens the receipt with every door QR.

/** The list for one tab; the page owns the Upcoming / Past toggle (pinned in its band). */
export function TicketList({ onOpen, tab }: { onOpen: (ticketId: string) => void; tab: "upcoming" | "past" }) {
  const { tickets, eventOf } = useCustomer();
  const isPast = (t: OwnedTicket) => {
    const e = eventOf(t.eventId);
    return !e || daysUntil(e.date) < 0 || t.status === "used";
  };
  const list = tickets
    .filter((t) => (tab === "past" ? isPast(t) : !isPast(t)))
    .sort((a, b) => (eventOf(a.eventId)?.date ?? "").localeCompare(eventOf(b.eventId)?.date ?? "") * (tab === "past" ? -1 : 1));
  if (!list.length) {
    return <EmptyState icon="ticket-outline" title={tab === "upcoming" ? "No tickets yet" : "No past events"} detail={tab === "upcoming" ? "Tickets you buy show up here with their QR codes." : undefined} />;
  }
  return (
    <Section title={tab === "upcoming" ? "Coming up" : "Been there"}>
      <View className="gap-3">
        {list.map((t) => (
          <TicketStub key={t.id} t={t} onOpen={() => onOpen(t.id)} />
        ))}
      </View>
    </Section>
  );
}
