import React from "react";
import { Screen } from "@sparkr/ui/components/kit";
import { TicketList } from "../../components/TicketList";
import { useAppNavigation } from "../../navigation/types";

// My Tickets as its own page (reached from Me); the Events tab shows the same list.

export default function TicketsScreen() {
  const nav = useAppNavigation();
  return (
    <Screen>
      <TicketList onOpen={(id) => nav.navigate("Ticket", { ticketId: id })} />
    </Screen>
  );
}
