import React, { useState } from "react";
import { Share, View } from "react-native";
import { colors } from "@sparkr/ui";
import MapPreview from "@sparkr/ui/components/map/MapPreview";
import { Button, EmptyState, Icon, money, OptionCard, Screen, Section, Text, useHeaderButton } from "@sparkr/ui/components/kit";
import { CoverTop, COVER_SCREEN_STYLE, useCoverHeader } from "../../components/CoverTop";
import { whenLabel } from "../../components/EventCards";
import { PlaceMark, placeLine } from "../../components/PlaceCards";
import { TicketSheet } from "../../components/Sheets";
import { useCustomer } from "../../context/CustomerContext";
import { daysUntil } from "../../lib/format";
import { EVENT_KIND } from "../../lib/places";
import { useAppNavigation, useParams } from "../../navigation/types";

// An event page (docs/07), laid out like a booking (`CoverTop`): photo, when and where, price and tickets left, the host business,
// the description and a map, with Get tickets. Tickets the customer already holds sit on top.

export default function EventScreen() {
  const nav = useAppNavigation();
  const { eventId } = useParams<"Event">();
  const { eventOf, placeOf, tickets } = useCustomer();
  const [buying, setBuying] = useState(false);
  const e = eventOf(eventId);
  // Transparent header over the photo; solid with the event's name once it has scrolled away.
  const { coverHeight, onScroll } = useCoverHeader(nav, e?.title ?? "Event");
  useHeaderButton(nav, e ? { label: "Share", icon: "share-outline", onPress: () => void Share.share({ message: `${e.title} · ${whenLabel(e)} at ${e.venue}. Tickets on Sparkr: https://sparkr.app/e/${e.id}` }) } : null);

  if (!e) return <EmptyState icon="ticket-outline" title="This event isn't available" />;
  const place = placeOf(e.placeId);
  const mine = tickets.filter((t) => t.eventId === e.id);
  const over = daysUntil(e.date) < 0;
  const soldOut = e.ticketsLeft === 0;

  return (
    <>
      {/* The booking page's look: the event's photo up top under a transparent header, the
          cream page riding over it with the host's round logo beside the title. */}
      <Screen band={false} onScroll={onScroll} scrollEventThrottle={16} style={COVER_SCREEN_STYLE}>
        <CoverTop
          place={place}
          cover={e.cover}
          coverIcon={EVENT_KIND[e.kind].icon}
          coverHeight={coverHeight}
          title={e.title}
          subtitle={
            <>
              <Text className="text-[15px] font-bold text-primaryDeep mt-1">{whenLabel(e)}</Text>
              <Text className="text-[13px] text-textMuted mt-0.5" numberOfLines={1}>
                {e.venue}
              </Text>
            </>
          }
        >
          {/* Price and tickets left on one line, then one full-width Get tickets button. */}
          <View className="flex-row items-end justify-between mt-5">
            <View>
              <Text className="text-xs text-textMuted">Per ticket</Text>
              <Text className="text-2xl font-extrabold text-primaryDeep">{money(e.price)}</Text>
            </View>
            {!over ? (
              <Text className={soldOut ? "text-sm font-semibold text-textMuted" : "text-sm font-semibold"}>
                {soldOut ? "Sold out" : `${e.ticketsLeft}/${e.ticketsTotal} left`}
              </Text>
            ) : null}
          </View>
          <Button size="lg" className="mt-4" disabled={over || soldOut} onPress={() => setBuying(true)}>
            <Icon name="ticket" size={18} color={colors.white} />
            <Text>{over ? "Ended" : soldOut ? "Sold out" : mine.length ? "Get more tickets" : "Get tickets"}</Text>
          </Button>
        </CoverTop>

        {mine.length ? (
          <Section title="Your tickets">
            {mine.map((t, i) => (
              <OptionCard key={t.id} className={i < mine.length - 1 ? "mb-3" : undefined} onPress={() => nav.navigate("Ticket", { ticketId: t.id })} accessibilityLabel="Open ticket">
                <Icon name="qr-code" size={26} color={colors.primaryDeep} />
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

        <Section title="Hosted by">
          <OptionCard onPress={() => nav.navigate("Place", { placeId: place.id })} accessibilityLabel={place.name}>
            <PlaceMark place={place} size={44} />
            <View className="flex-1 ml-3">
              <Text className="font-bold text-[15px]">{place.name}</Text>
              <Text className="text-xs text-textMuted mt-0.5" numberOfLines={1}>
                {placeLine(place)}
              </Text>
            </View>
            <Icon name="chevron-forward" size={18} color={colors.textMuted} />
          </OptionCard>
        </Section>

        <Section title="About">
          <Text className="text-sm leading-[21px]">{e.description}</Text>
        </Section>

        <Section title="Location">
          <MapPreview address={e.address} />
        </Section>
      </Screen>
      <TicketSheet event={e} visible={buying} onClose={() => setBuying(false)} onBought={(id) => nav.navigate("Ticket", { ticketId: id })} />
    </>
  );
}
