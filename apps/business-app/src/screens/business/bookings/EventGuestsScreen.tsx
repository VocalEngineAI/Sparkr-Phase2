import React, { useState } from "react";
import { Alert, View } from "react-native";
import { colors } from "@sparkr/ui";
import type { Ticket } from "@sparkr/shared";
import { Avatar, Badge, EmptyState, LinkButton, Screen, Text, useHeaderButton } from "@sparkr/ui/components/kit";
import { SlidingTabs } from "@sparkr/ui/components/SlidingTabs";
import { Input } from "@sparkr/ui/components/ui/input";
import { isClosed } from "../../../components/business/events/common";
import { useToast } from "@sparkr/ui/components/Toast";
import { useBookings } from "../../../context/BookingsContext";
import type { BookingsScreenProps } from "../../../navigation/businessTypes";
import { Icon } from "@sparkr/ui/components/icons";

// Everyone with a ticket to one event (slide 53): who has come in and who hasn't, behind the
// All / Not in yet / Checked in tabs with a search, and a check-in by name for when a QR
// can't be scanned (the ticket is marked used, same as at the door). The header opens the
// scanner. Read-only once the event is over.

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

  const tabs = [
    ["all", `All (${guests.length})`],
    ["valid", closed ? `Didn't come (${guests.length - used})` : `Not in yet (${guests.length - used})`],
    ["used", `Checked in (${used})`],
  ] as const;

  return (
    <Screen bandContent={<SlidingTabs bleed options={tabs} value={filter} onChange={setFilter} />}>
      {/* The search pill: the one place the plain ui Input is used. */}
      <View>
        <Input placeholder="Search by name or ticket code" value={query} onChangeText={setQuery} autoCorrect={false} className="rounded-full bg-muted border-0 pl-11" />
        <View className="absolute left-4 top-0 bottom-0 justify-center" pointerEvents="none">
          <Icon name="search" size={18} color={colors.text} />
        </View>
      </View>

      {shown.length === 0 ? (
        <EmptyState icon="people-outline" title={guests.length === 0 ? "No tickets sold yet" : "No one matches"} />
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
                <Icon name="checkmark-circle" size={24} color={colors.green} accessibilityLabel="Checked in" />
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
