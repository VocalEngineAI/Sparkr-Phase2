import React, { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { EmptyState, Screen } from "@sparkr/ui/components/kit";
import { DownloadReceiptButton, ReceiptPrinter, ReceiptSlip } from "../../components/ReceiptPrinter";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import { useParams } from "../../navigation/types";

// One purchase's tickets (docs/07): only the printed receipt slip, which carries the single-use QR
// per ticket (swiped through when there's more than one), and a Download button at the bottom.
// Staff scan the QR at the door in the business app, which marks it used.

export default function TicketScreen() {
  const { ticketId, fresh } = useParams<"Ticket">();
  const { tickets, eventOf, placeOf } = useCustomer();
  const { width } = useWindowDimensions();
  // Right after buying, the receipt prints over the page once; closing it shows the ticket.
  const [printing, setPrinting] = useState(!!fresh);
  const t = tickets.find((x) => x.id === ticketId);
  if (!t) return <EmptyState icon="ticket-outline" title="Ticket not found" />;
  const e = eventOf(t.eventId);
  const used = t.status === "used" || (!!e && daysUntil(e.date) < 0);
  const pageW = width - 40;
  const host = e ? placeOf(e.placeId).name : undefined;

  return (
    <>
      <ReceiptPrinter visible={printing} onDone={() => setPrinting(false)} ticket={t} event={e} host={host} />
      <Screen flat>
        <View className="items-center mt-2">
          <ReceiptSlip ticket={t} event={e} width={Math.min(340, pageW)} used={used} />
        </View>
        <DownloadReceiptButton ticket={t} event={e} host={host} className="mt-6" />
      </Screen>
    </>
  );
}
