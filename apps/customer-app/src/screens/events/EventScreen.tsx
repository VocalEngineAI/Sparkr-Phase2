import React, { useState } from "react";
import { Share, View } from "react-native";
import { colors } from "@sparkr/ui";
import MapPreview from "@sparkr/ui/components/map/MapPreview";
import { Button, EmptyState, Icon, ListCard, ListRow, money, OptionCard, Screen, Section, Text } from "@sparkr/ui/components/kit";
import { CoverTop, COVER_SCREEN_STYLE, useCoverHeader } from "../../components/CoverTop";
import { whenLabel } from "../../components/EventCards";
import { TicketSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { clock, dayLabel, daysUntil, relDay } from "../../lib/format";
import { EVENT_KIND } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// An event page (docs/07): the event's photo with its name on the bottom-left corner (no host
// logo), then the details as flat rows (when, where, price), the description, Get tickets and
// Share (in that order) after all of that, and the map under the buttons. Tickets already held
// follow.

export default function EventScreen() {
  const nav = useAppNavigation();
  const { eventId } = useParams<"Event">();
  const { eventOf, placeOf, tickets } = useCustomer();
  const [buying, setBuying] = useState(false);
  const e = eventOf(eventId);
  // Transparent header over the photo; solid with the event's name once it has scrolled away.
  const { coverHeight, onScroll } = useCoverHeader(nav, e?.title ?? "Event");

  if (!e) return <EmptyState icon="ticket-outline" title="This event isn't available" />;
  const place = placeOf(e.placeId);
  const mine = tickets.filter((t) => t.eventId === e.id);
  const over = daysUntil(e.date) < 0;
  const soldOut = e.ticketsLeft === 0;

  return (
    <>
      <Screen band={false} onScroll={onScroll} scrollEventThrottle={16} style={COVER_SCREEN_STYLE}>
        <CoverTop
          place={place}
          logo={false}
          cover={e.cover}
          coverIcon={EVENT_KIND[e.kind].icon}
          coverHeight={coverHeight}
          title={e.title}
          subtitle={
            <Text className="text-[13px] font-semibold text-white/85 mt-1" numberOfLines={1}>
              by {place.name}
            </Text>
          }
        >
          <ListCard>
            <ListRow
              tile={<Icon name="calendar-outline" size={22} color={colors.text} />}
              title={relDay(e.date) === dayLabel(e.date) ? dayLabel(e.date) : `${relDay(e.date)} · ${dayLabel(e.date)}`}
              subtitle={`${clock(e.startTime)}${e.endTime ? ` – ${clock(e.endTime)}` : ""}`}
            />
            <ListRow tile={<Icon name="location-outline" size={22} color={colors.text} />} title={e.venue} subtitle={e.address} />
            {/* The price alone; the count left is not shown. Ended / sold out still say so. */}
            <ListRow tile={<Icon name="ticket-outline" size={22} color={colors.text} />} title={`${money(e.price)} per ticket`} subtitle={over ? "This event has ended" : soldOut ? "Sold out" : undefined} last />
          </ListCard>

          <Text className="text-[17px] font-bold mt-6">About this event</Text>
          <Text className="text-sm leading-[22px] text-text mt-2">{e.description}</Text>

          <Button size="lg" className="mt-6" disabled={over || soldOut} onPress={() => setBuying(true)}>
            <Text>{over ? "Ended" : soldOut ? "Sold out" : "Get tickets"}</Text>
          </Button>

          <Button
            variant="outline"
            size="lg"
            className="mt-3"
            onPress={() => void Share.share({ message: `${e.title} · ${whenLabel(e)} at ${e.venue}. Tickets on Sparkr: https://sparkr.app/e/${e.id}` })}
          >
            <Icon name="share-outline" size={18} color={colors.text} />
            <Text>Share</Text>
          </Button>

          <View className="mt-5">
            <MapPreview address={e.address} openButton={false} />
          </View>
        </CoverTop>

        {mine.length ? (
          <Section title="Your tickets">
            {mine.map((t, i) => (
              <OptionCard
                key={t.id}
                className={i < mine.length - 1 ? "mb-3" : undefined}
                onPress={() => nav.navigate("Ticket", { ticketId: t.id })}
                accessibilityLabel="Open ticket"
              >
                <Icon name="qr-code-outline" size={22} color={colors.text} />
                <View className="flex-1 ml-3">
                  <Text className="font-bold">
                    {t.qty} {t.qty === 1 ? "ticket" : "tickets"} · {money(t.paid, true)}
                  </Text>
                  <Text className="text-xs text-textMuted mt-0.5">Bought {t.bought}</Text>
                </View>
                <Icon name="chevron-forward" size={18} color={colors.textMuted} />
              </OptionCard>
            ))}
          </Section>
        ) : null}
      </Screen>
      <TicketSheet event={e} visible={buying} onClose={() => setBuying(false)} onBought={(id) => nav.navigate("Ticket", { ticketId: id, fresh: true })} />
    </>
  );
}
