import React, { useState } from "react";
import { Screen } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "../../components/SlidingTabs";
import { TicketList } from "../../components/TicketList";
import { useAppNavigation } from "../../navigation/types";

// My Tickets (reached from Activity → More): Upcoming / Past as the pinned underlined tabs
// every two-way page toggle uses, then the list.

const TABS = [
  ["upcoming", "Upcoming"],
  ["past", "Past"],
] as const;

export default function TicketsScreen() {
  const nav = useAppNavigation();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  return (
    <Screen flat sticky bandContent={<SlidingTabs bleed options={TABS} value={tab} onChange={setTab} />}>
      <TicketList tab={tab} onOpen={(id) => nav.navigate("Ticket", { ticketId: id })} />
    </Screen>
  );
}
