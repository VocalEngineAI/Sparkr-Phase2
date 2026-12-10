import React, { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { BusinessEvent, Ticket } from "@sparkr/shared";
import QrScanner from "../../../components/business/QrScanner";
import { Button, Card, Text } from "../../../components/business/kit";
import { isClosed } from "../../../components/business/events/common";
import { useToast } from "../../../components/business/Toast";
import { useBookings } from "../../../context/BookingsContext";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";

// Event entry (slide 53): staff scan the ticket QR; a valid ticket is marked as used so it
// can only be used once. Tickets live in BookingsContext, so an admitted guest shows as
// checked in on the event's guest list. Opened for one event (from its detail, or picked on
// the hub) a ticket for another event is turned away; opened for all events it isn't.
// Demo codes: SPK-OMK-1001, SPK-OMK-1002 (valid), SPK-OMK-1003 (valid), SPK-HRW-4001
// (already used, Hand Roll Workshop), SPK-SAKE-2001 (Sake Tasting).

type Result =
  | { kind: "valid"; ticket: Ticket }
  | { kind: "used"; ticket: Ticket }
  | { kind: "other_event"; ticket: Ticket }
  | { kind: "ended"; ticket: Ticket }
  | { kind: "unknown"; code: string };

export default function TicketScannerScreen({ route, navigation }: BookingsScreenProps<"TicketScanner">) {
  const eventId = route.params?.eventId;
  const { events, tickets, admitTicket } = useBookings();
  const toast = useToast();
  const event = events.find((e) => e.id === eventId);
  const [result, setResult] = useState<Result | null>(null);

  const lookup = (code: string) => {
    const ticket = tickets.find((t) => t.code.toUpperCase() === code.toUpperCase());
    if (!ticket) return setResult({ kind: "unknown", code });
    if (eventId && ticket.eventId !== eventId) return setResult({ kind: "other_event", ticket });
    if (ticket.status === "used") return setResult({ kind: "used", ticket });
    const ticketEvent = events.find((e) => e.id === ticket.eventId);
    if (ticketEvent && isClosed(ticketEvent)) return setResult({ kind: "ended", ticket });
    setResult({ kind: "valid", ticket });
  };

  const admit = (t: Ticket) => {
    admitTicket(t.code);
    setResult(null);
    toast.success("Checked in", t.holder);
  };

  return (
    <QrScanner
      title="Ticket scanner"
      subtitle={event ? event.title : "All events"}
      onClose={() => navigation.goBack()}
      onScan={lookup}
      paused={!!result}
      manualPlaceholder="Ticket code, e.g. SPK-OMK-1001"
      result={
        result ? (
          <ResultPanel result={result} events={events} onAdmit={admit} onDismiss={() => setResult(null)} />
        ) : undefined
      }
    />
  );
}

function ResultPanel({
  result,
  events,
  onAdmit,
  onDismiss,
}: {
  result: Result;
  events: BusinessEvent[];
  onAdmit: (t: Ticket) => void;
  onDismiss: () => void;
}) {
  const ticketEvent = "ticket" in result ? events.find((e) => e.id === result.ticket.eventId) : undefined;
  const ok = result.kind === "valid";
  const title =
    result.kind === "valid"
      ? "Valid ticket"
      : result.kind === "used"
        ? "Already used"
        : result.kind === "other_event"
          ? "Different event"
          : result.kind === "ended"
            ? "Event has ended"
            : "Ticket not found";
  const detail =
    result.kind === "unknown"
      ? `“${result.code}” isn't a Sparkr ticket.`
      : result.kind === "used"
        ? `${result.ticket.holder} · scanned at ${result.ticket.usedAt}`
        : `${result.ticket.holder} · ${ticketEvent?.title ?? ""}`;

  return (
    <Card className="p-5">
      <View className="flex-row items-center gap-3">
        <Ionicons
          name={ok ? "checkmark-circle" : "close-circle"}
          size={40}
          color={ok ? colors.success : colors.warning}
        />
        <View className="flex-1">
          <Text className={`text-xl font-extrabold ${ok ? "text-green" : "text-coral"}`}>{title}</Text>
          <Text className="text-sm text-textMuted">{detail}</Text>
        </View>
      </View>
      {"ticket" in result ? <Text className="text-xs text-textMuted mt-2">{result.ticket.code}</Text> : null}
      <View className="flex-row gap-2 mt-4">
        {ok ? (
          <>
            <Button variant="outline" className="flex-1" onPress={onDismiss}>
              <Text>Cancel</Text>
            </Button>
            <Button className="flex-1" onPress={() => onAdmit(result.ticket)}>
              <Text>Mark as used</Text>
            </Button>
          </>
        ) : (
          <Button className="flex-1" onPress={onDismiss}>
            <Text>Scan next</Text>
          </Button>
        )}
      </View>
    </Card>
  );
}
