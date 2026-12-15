import React, { useState } from "react";
import { Screen, Segmented } from "@sparkr/ui/components/kit";
import { TicketList } from "../../components/TicketList";
import { useAppNavigation } from "../../navigation/types";

// My Tickets as its own page (reached from Me); the Events tab shows the same list.

export default function TicketsScreen() {
  const nav = useAppNavigation();
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  return (
    <Screen
      bandContent={
        <Segmented
          onBand
          options={[
            ["upcoming", "Upcoming"],
            ["past", "Past"],
          ]}
          value={tab}
          onChange={setTab}
        />
      }
    >
      <TicketList tab={tab} onTabChange={setTab} hideSegmented onOpen={(id) => nav.navigate("Ticket", { ticketId: id })} />
    </Screen>
  );
}
