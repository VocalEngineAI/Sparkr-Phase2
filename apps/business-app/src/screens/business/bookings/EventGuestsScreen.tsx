import React, { useState } from "react";
import { Alert, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors } from "@sparkr/ui";
import type { Ticket } from "@sparkr/shared";
import { Avatar, Badge, EmptyState, LinkButton, Screen, Segmented, Text, useHeaderButton } from "../../../components/business/kit";
import { Input } from "../../../components/ui/input";
import { isClosed } from "../../../components/business/events/common";
import { useToast } from "../../../components/business/Toast";
import { useBookings } from "../../../context/BookingsContext";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";

// Everyone with a ticket to one event (slide 53): who has come in and who hasn't, with a
// search and a filter, and a check-in by name for when a QR can't be scanned (the ticket is
// marked used, same as at the door). The header opens the scanner. Read-only once the event
// is over. Under the plain band like other list screens: no title, no totals.

type Filter = "all" | "valid" | "used";

export default function EventGuestsScreen({ route, navigation }: BookingsScreenProps<"EventGuests">) {
  const { events, tickets, admitTicket } = useBookings();
  const toast = useToast();
  const e = events.find((x) => x.id === route.params.eventId);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");

  const closed = e ? isClosed(e) : true;
  useHeaderButton(navigation, e && !closed ? { label: "Scan", icon: "qr-code-outline", onPress: () => navigation.navigate("TicketScanner", { eventId: e.id }) } : null);

  if (!e) return <EmptyState icon="ticket-outline" title="Event not found" />;

  const guests = tickets.filter((t) => t.eventId === e.id);
  const used = guests.filter((t) => t.status === "used").length;
  const q = query.trim().toLowerCase();
  const shown = guests.filter((t) => (filter === "all" || t.status === filter) && (!q || t.holder.toLowerCase().includes(q) || t.code.toLowerCase().includes(q)));

  const checkIn = (t: Ticket) =>
    Alert.alert("Check in without scanning?", `${t.holder}'s ticket is marked as used, so its QR won't work at the door afterwards.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Check in",
        onPress: () => {
          admitTicket(t.code);
          toast.success("Checked in", t.holder);
        },
      },
    ]);

  return (
    <Screen>
      <View className="gap-3">
        <Input placeholder="Search by name or ticket code" value={query} onChangeText={setQuery} autoCorrect={false} />
        <Segmented
          options={[
            ["all", `All (${guests.length})`],
            ["valid", closed ? `Didn't come (${guests.length - used})` : `Not in yet (${guests.length - used})`],
            ["used", `Checked in (${used})`],
          ]}
          value={filter}
          onChange={setFilter}
        />
      </View>

      {shown.length === 0 ? (
        <EmptyState icon="people-outline" title={guests.length === 0 ? "No tickets sold yet" : "No one matches"} detail={guests.length === 0 ? "Buyers show up here with their ticket." : undefined} />
      ) : (
        <View>
          {shown.map((t, i) => (
            <View key={t.code} className={`flex-row items-center py-3 ${i < shown.length - 1 ? "border-b border-border" : ""}`}>
              <Avatar name={t.holder} size={40} tone={t.status === "used" ? "success" : "primary"} />
              <View className="flex-1 ml-3">
                <Text className="text-sm font-semibold">{t.holder}</Text>
                <Text className="text-xs text-textMuted" numberOfLines={1}>
                  {[t.code, t.promoCode ? `code ${t.promoCode}` : null, t.referredBy ? `via ${t.referredBy}` : null].filter(Boolean).join(" · ")}
                </Text>
              </View>
              {t.status === "used" ? (
                <Ionicons name="checkmark-circle" size={24} color={colors.green} accessibilityLabel="Checked in" />
              ) : closed ? (
                <Badge label="Didn't come" />
              ) : (
                <LinkButton label="Check in" onPress={() => checkIn(t)} />
              )}
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
