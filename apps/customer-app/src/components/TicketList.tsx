import React, { useState } from "react";
import { View } from "react-native";
import type { OwnedTicket } from "@sparkr/shared";
import { colors } from "@sparkr/ui";
import { Badge, EmptyState, Icon, OptionCard, Section, Segmented, Text } from "@sparkr/ui/components/kit";
import { cn } from "@sparkr/ui/lib/utils";
import { DateTile, whenLabel } from "./EventCards";
import { useCustomer } from "../context/CustomerContext";
import { daysUntil } from "../lib/format";

// My Tickets (docs/07): every ticket bought, upcoming or past. Each row opens the ticket's QR.

export function TicketRow({ t, onPress, last }: { t: OwnedTicket; onPress: () => void; last?: boolean }) {
  const { eventOf } = useCustomer();
  const e = eventOf(t.eventId);
  const past = !e || daysUntil(e.date) < 0 || t.status === "used";
  return (
    <OptionCard className={cn(!last && "mb-3")} onPress={onPress} accessibilityLabel={e ? `${e.title} ticket` : "Ticket"}>
      {e ? <DateTile date={e.date} tint /> : null}
      <View className="flex-1 ml-3">
        <Text className={cn("font-bold text-[15px]", past && "text-textMuted")} numberOfLines={1}>
          {e?.title ?? "Past event"}
        </Text>
        <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
          {e ? whenLabel(e) : t.bought}
        </Text>
        <View className="flex-row items-center gap-2 mt-1.5">
          <Badge label={`${t.qty} ${t.qty === 1 ? "ticket" : "tickets"}`} tone={past ? "neutral" : "primary"} icon="ticket" />
          {t.status === "used" ? <Badge label="Used" tone="neutral" /> : null}
        </View>
      </View>
      <Icon name="qr-code-outline" size={22} color={past ? colors.textMuted : colors.primaryDeep} />
    </OptionCard>
  );
}

export function TicketList({
  onOpen,
  tab: tabProp,
  onTabChange,
  hideSegmented,
}: {
  onOpen: (ticketId: string) => void;
  /** Controlled tab, when the page shows the toggle itself (e.g. up in the band). */
  tab?: "upcoming" | "past";
  onTabChange?: (t: "upcoming" | "past") => void;
  hideSegmented?: boolean;
}) {
  const { tickets, eventOf } = useCustomer();
  const [tabState, setTabState] = useState<"upcoming" | "past">("upcoming");
  const tab = tabProp ?? tabState;
  const setTab = onTabChange ?? setTabState;
  const isPast = (t: OwnedTicket) => {
    const e = eventOf(t.eventId);
    return !e || daysUntil(e.date) < 0 || t.status === "used";
  };
  const list = tickets
    .filter((t) => (tab === "past" ? isPast(t) : !isPast(t)))
    .sort((a, b) => (eventOf(a.eventId)?.date ?? "").localeCompare(eventOf(b.eventId)?.date ?? "") * (tab === "past" ? -1 : 1));
  return (
    <>
      {hideSegmented ? null : (
        <Segmented
          options={[
            ["upcoming", "Upcoming"],
            ["past", "Past"],
          ]}
          value={tab}
          onChange={setTab}
        />
      )}
      {list.length ? (
        <Section title={tab === "upcoming" ? "Coming up" : "Been there"} count={list.length}>
          {list.map((t, i) => (
            <TicketRow key={t.id} t={t} onPress={() => onOpen(t.id)} last={i === list.length - 1} />
          ))}
        </Section>
      ) : (
        <EmptyState icon="ticket-outline" title={tab === "upcoming" ? "No tickets yet" : "No past events"} detail={tab === "upcoming" ? "Tickets you buy show up here with their QR codes." : undefined} />
      )}
    </>
  );
}
