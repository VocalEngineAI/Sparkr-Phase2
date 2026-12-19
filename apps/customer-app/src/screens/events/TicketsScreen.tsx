import React, { useState } from "react";
import { Screen } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "../../components/SlidingTabs";
import { TicketList } from "../../components/TicketList";
import { useAppNavigation } from "../../navigation/types";

// My Tickets as its own page (reached from Me); the Events tab shows the same list.

const TABS = [
  ["upcoming", "Upcoming"],
  ["past", "Past"],
] as const;

export default function TicketsScreen() {
  const nav = useAppNavigation();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  return (
    <Screen flat sticky bandContent={<SlidingTabs options={TABS} value={tab} onChange={setTab} />}>
      <TicketList tab={tab} onTabChange={setTab} hideSegmented onOpen={(id) => nav.navigate("Ticket", { ticketId: id })} />
    </Screen>
  );
}
